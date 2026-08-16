import { Injectable } from '@nestjs/common';
import { CheckInStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { HabitsService } from '../habits/habits.service';

function startOfDayUTC(d = new Date()): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

function weekBounds(date = new Date()): { start: Date; end: Date } {
  const start = startOfDayUTC(date);
  const day = start.getUTCDay();
  const diff = day === 0 ? -6 : 1 - day;
  start.setUTCDate(start.getUTCDate() + diff);
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 6);
  return { start, end };
}

@Injectable()
export class ReviewsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly habitsService: HabitsService,
  ) {}

  async weekly(userId: string) {
    const { start, end } = weekBounds();
    const habits = await this.prisma.habit.findMany({
      where: { userId, active: true },
    });

    const habitSummaries = await Promise.all(
      habits.map(async (h) => {
        const stats = await this.habitsService.getStats(userId, h.id);
        const checkIns = await this.prisma.checkIn.findMany({
          where: {
            habitId: h.id,
            date: { gte: start, lte: end },
          },
        });
        return {
          habit: {
            id: h.id,
            name: h.name,
            category: h.category,
            targetPerWeek: h.targetPerWeek,
          },
          done: checkIns.filter((c) => c.status === CheckInStatus.DONE).length,
          skipped: checkIns.filter((c) => c.status === CheckInStatus.SKIPPED).length,
          streak: stats.streak,
          consistency7: stats.consistency7,
        };
      }),
    );

    const overall =
      habitSummaries.length === 0
        ? 0
        : Math.round(
            habitSummaries.reduce((s, h) => s + h.consistency7, 0) /
              habitSummaries.length,
          );

    const recommendations = await this.prisma.recommendation.findMany({
      where: { userId, periodStart: start },
      include: { habit: { select: { id: true, name: true } } },
      orderBy: { createdAt: 'asc' },
    });

    return {
      periodStart: start,
      periodEnd: end,
      overallConsistency: overall,
      habits: habitSummaries,
      recommendations,
    };
  }

  async monthly(userId: string) {
    const now = new Date();
    const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    const end = startOfDayUTC();

    const habits = await this.prisma.habit.findMany({
      where: { userId, active: true },
    });

    const habitSummaries = await Promise.all(
      habits.map(async (h) => {
        const stats = await this.habitsService.getStats(userId, h.id);
        return {
          habit: { id: h.id, name: h.name, category: h.category },
          consistency30: stats.consistency30,
          streak: stats.streak,
          doneLast30: stats.doneLast30,
        };
      }),
    );

    const strongest = [...habitSummaries].sort(
      (a, b) => b.consistency30 - a.consistency30,
    )[0];
    const weakest = [...habitSummaries].sort(
      (a, b) => a.consistency30 - b.consistency30,
    )[0];

    const accepted = await this.prisma.recommendation.count({
      where: {
        userId,
        status: 'ACCEPTED',
        createdAt: { gte: start },
      },
    });

    return {
      periodStart: start,
      periodEnd: end,
      habits: habitSummaries,
      strongest,
      weakest,
      acceptedRecommendations: accepted,
    };
  }
}
