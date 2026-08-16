import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import {
  CheckInStatus,
  Frequency,
  RecommendationStatus,
  RecommendationType,
  Prisma,
} from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { HabitsService } from '../habits/habits.service';

type HabitWithStats = {
  id: string;
  name: string;
  category: string | null;
  frequency: Frequency;
  targetPerWeek: number;
  targetValue: number | null;
  unit: string | null;
  consistency7: number;
  consistency14: number;
  active: boolean;
};

const EXPAND_SUGGESTIONS: Record<string, { name: string; targetValue?: number; unit?: string }> = {
  health: { name: 'Stretch for 5 minutes', targetValue: 5, unit: 'min' },
  mind: { name: 'Journal 3 lines', targetValue: 3, unit: 'lines' },
  sleep: { name: 'No screens 30 min before bed', targetValue: 30, unit: 'min' },
  focus: { name: 'Single-task sprint', targetValue: 25, unit: 'min' },
};

function startOfDayUTC(d = new Date()): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

function weekBounds(date = new Date()): { start: Date; end: Date } {
  const start = startOfDayUTC(date);
  const day = start.getUTCDay();
  const diff = day === 0 ? -6 : 1 - day; // Monday start
  start.setUTCDate(start.getUTCDate() + diff);
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 6);
  return { start, end };
}

@Injectable()
export class RecommendationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly habitsService: HabitsService,
  ) {}

  async getCurrent(userId: string) {
    const { start } = weekBounds();
    const pending = await this.prisma.recommendation.findMany({
      where: {
        userId,
        status: { in: [RecommendationStatus.PENDING, RecommendationStatus.SNOOZED] },
        periodStart: start,
      },
      include: { habit: { select: { id: true, name: true, category: true } } },
      orderBy: { createdAt: 'asc' },
    });

    if (pending.length > 0) return pending;

    // Auto-generate if none for this week
    return this.generateForUser(userId);
  }

  async generateForUser(userId: string) {
    const { start, end } = weekBounds();

    await this.prisma.recommendation.updateMany({
      where: {
        userId,
        status: RecommendationStatus.PENDING,
        periodStart: { lt: start },
      },
      data: { status: RecommendationStatus.DISMISSED },
    });

    const existing = await this.prisma.recommendation.count({
      where: { userId, periodStart: start },
    });
    if (existing > 0) {
      return this.prisma.recommendation.findMany({
        where: { userId, periodStart: start },
        include: { habit: { select: { id: true, name: true, category: true } } },
        orderBy: { createdAt: 'asc' },
      });
    }

    const habits = await this.prisma.habit.findMany({
      where: { userId, active: true },
    });

    const scored: HabitWithStats[] = [];
    for (const h of habits) {
      const stats = await this.habitsService.getStats(userId, h.id);
      const since14 = startOfDayUTC();
      since14.setUTCDate(since14.getUTCDate() - 13);
      const checkIns = await this.prisma.checkIn.findMany({
        where: { habitId: h.id, date: { gte: since14 } },
      });
      const done14 = checkIns.filter((c) => c.status === CheckInStatus.DONE).length;
      const expected14 = Math.max(1, Math.round((h.targetPerWeek / 7) * 14));
      const consistency14 = Math.min(100, Math.round((done14 / expected14) * 100));

      scored.push({
        id: h.id,
        name: h.name,
        category: h.category,
        frequency: h.frequency,
        targetPerWeek: h.targetPerWeek,
        targetValue: h.targetValue,
        unit: h.unit,
        consistency7: stats.consistency7,
        consistency14,
        active: h.active,
      });
    }

    const candidates: Prisma.RecommendationCreateManyInput[] = [];

    // PRUNE if too many habits
    if (scored.length > 7) {
      const weakest = [...scored].sort((a, b) => a.consistency7 - b.consistency7)[0];
      candidates.push({
        userId,
        habitId: weakest.id,
        type: RecommendationType.PRUNE,
        title: `Pause "${weakest.name}"`,
        description: `You have ${scored.length} active habits. Pausing your lowest-consistency habit can free focus for the ones that stick.`,
        payload: { action: 'deactivate' },
        periodStart: start,
        periodEnd: end,
      });
    }

    for (const h of scored) {
      if (candidates.length >= 3) break;

      if (h.consistency14 >= 80 && h.consistency7 >= 80) {
        const nextTarget = Math.min(7, h.targetPerWeek + 1);
        const nextValue =
          h.targetValue != null ? Math.round(h.targetValue * 1.5) || h.targetValue + 1 : null;
        candidates.push({
          userId,
          habitId: h.id,
          type: RecommendationType.INTENSIFY,
          title: `Level up "${h.name}"`,
          description:
            nextValue != null
              ? `You've been consistent. Try ${nextValue}${h.unit ? ` ${h.unit}` : ''} instead of ${h.targetValue}.`
              : `Bump from ${h.targetPerWeek}×/week to ${nextTarget}×/week.`,
          payload: {
            action: 'intensify',
            targetPerWeek: nextTarget,
            targetValue: nextValue,
          },
          periodStart: start,
          periodEnd: end,
        });
        continue;
      }

      if (h.consistency7 >= 40 && h.consistency7 < 80) {
        candidates.push({
          userId,
          habitId: h.id,
          type: RecommendationType.STABILIZE,
          title: `Stabilize "${h.name}"`,
          description: `You're at ${h.consistency7}% this week. Keep the same target and protect a consistent time slot.`,
          payload: { action: 'stabilize' },
          periodStart: start,
          periodEnd: end,
        });
        continue;
      }

      if (h.consistency7 < 40) {
        const simpler = Math.max(1, h.targetPerWeek - 2);
        candidates.push({
          userId,
          habitId: h.id,
          type: RecommendationType.SIMPLIFY,
          title: `Simplify "${h.name}"`,
          description: `At ${h.consistency7}% consistency, shrinking to ${simpler}×/week makes it easier to rebuild momentum.`,
          payload: { action: 'simplify', targetPerWeek: simpler },
          periodStart: start,
          periodEnd: end,
        });
      }
    }

    // EXPAND if a category is strong and we have room
    if (candidates.length < 3 && scored.length < 7) {
      const byCat = new Map<string, HabitWithStats[]>();
      for (const h of scored) {
        if (!h.category) continue;
        const list = byCat.get(h.category) ?? [];
        list.push(h);
        byCat.set(h.category, list);
      }
      for (const [cat, list] of byCat) {
        if (candidates.length >= 3) break;
        const avg =
          list.reduce((s, h) => s + h.consistency7, 0) / Math.max(1, list.length);
        const suggestion = EXPAND_SUGGESTIONS[cat];
        if (avg >= 75 && suggestion) {
          const already = scored.some(
            (h) => h.name.toLowerCase() === suggestion.name.toLowerCase(),
          );
          if (!already) {
            candidates.push({
              userId,
              habitId: list[0].id,
              type: RecommendationType.EXPAND,
              title: `Add "${suggestion.name}"`,
              description: `Your ${cat} habits are strong. A small adjacent habit can compound progress.`,
              payload: {
                action: 'expand',
                name: suggestion.name,
                category: cat,
                targetValue: suggestion.targetValue,
                unit: suggestion.unit,
                targetPerWeek: 3,
              },
              periodStart: start,
              periodEnd: end,
            });
          }
        }
      }
    }

    // Fallback stabilize message if nothing matched
    if (candidates.length === 0 && scored.length > 0) {
      const h = scored[0];
      candidates.push({
        userId,
        habitId: h.id,
        type: RecommendationType.STABILIZE,
        title: 'Keep building consistency',
        description:
          'Not enough signal for a big change yet. Focus on showing up this week — EVOLVE will suggest upgrades when patterns emerge.',
        payload: { action: 'stabilize' },
        periodStart: start,
        periodEnd: end,
      });
    }

    await this.prisma.recommendation.createMany({ data: candidates.slice(0, 3) });

    return this.prisma.recommendation.findMany({
      where: { userId, periodStart: start },
      include: { habit: { select: { id: true, name: true, category: true } } },
      orderBy: { createdAt: 'asc' },
    });
  }

  async accept(userId: string, id: string) {
    const rec = await this.getOwned(userId, id);
    if (rec.status !== RecommendationStatus.PENDING && rec.status !== RecommendationStatus.SNOOZED) {
      throw new BadRequestException('Recommendation already resolved');
    }

    const payload = rec.payload as Record<string, unknown>;

    await this.prisma.$transaction(async (tx) => {
      if (rec.type === RecommendationType.INTENSIFY && rec.habitId) {
        await tx.habit.update({
          where: { id: rec.habitId },
          data: {
            targetPerWeek: (payload.targetPerWeek as number) ?? undefined,
            targetValue: (payload.targetValue as number | null) ?? undefined,
          },
        });
      } else if (rec.type === RecommendationType.SIMPLIFY && rec.habitId) {
        await tx.habit.update({
          where: { id: rec.habitId },
          data: { targetPerWeek: payload.targetPerWeek as number },
        });
      } else if (rec.type === RecommendationType.PRUNE && rec.habitId) {
        await tx.habit.update({
          where: { id: rec.habitId },
          data: { active: false },
        });
      } else if (rec.type === RecommendationType.EXPAND) {
        await tx.habit.create({
          data: {
            userId,
            name: payload.name as string,
            category: payload.category as string,
            frequency: Frequency.DAILY,
            targetPerWeek: (payload.targetPerWeek as number) ?? 3,
            targetValue: (payload.targetValue as number | undefined) ?? null,
            unit: (payload.unit as string | undefined) ?? null,
          },
        });
      }

      await tx.recommendation.update({
        where: { id },
        data: { status: RecommendationStatus.ACCEPTED },
      });
    });

    return this.prisma.recommendation.findUnique({
      where: { id },
      include: { habit: { select: { id: true, name: true, category: true } } },
    });
  }

  async dismiss(userId: string, id: string) {
    await this.getOwned(userId, id);
    return this.prisma.recommendation.update({
      where: { id },
      data: { status: RecommendationStatus.DISMISSED },
    });
  }

  async snooze(userId: string, id: string) {
    await this.getOwned(userId, id);
    return this.prisma.recommendation.update({
      where: { id },
      data: { status: RecommendationStatus.SNOOZED },
    });
  }

  private async getOwned(userId: string, id: string) {
    const rec = await this.prisma.recommendation.findUnique({ where: { id } });
    if (!rec || rec.userId !== userId) {
      throw new NotFoundException('Recommendation not found');
    }
    return rec;
  }

  async generateForAllUsers() {
    const users = await this.prisma.user.findMany({
      where: { onboarded: true },
      select: { id: true },
    });
    for (const u of users) {
      await this.generateForUser(u.id);
    }
    return { generatedFor: users.length };
  }
}
