import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { Frequency, CheckInStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateHabitDto } from './dto/create-habit.dto';
import { UpdateHabitDto } from './dto/update-habit.dto';

function startOfDayUTC(d = new Date()): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

function daysAgoUTC(n: number): Date {
  const d = startOfDayUTC();
  d.setUTCDate(d.getUTCDate() - n);
  return d;
}

@Injectable()
export class HabitsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(userId: string, active?: boolean) {
    return this.prisma.habit.findMany({
      where: {
        userId,
        ...(active === undefined ? {} : { active }),
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  async findOne(userId: string, id: string) {
    const habit = await this.prisma.habit.findUnique({ where: { id } });
    if (!habit || habit.userId !== userId) {
      throw new NotFoundException('Habit not found');
    }
    return habit;
  }

  async create(userId: string, dto: CreateHabitDto) {
    return this.prisma.habit.create({
      data: {
        userId,
        name: dto.name,
        category: dto.category,
        frequency: dto.frequency ?? Frequency.DAILY,
        targetPerWeek: dto.targetPerWeek ?? (dto.frequency === Frequency.WEEKLY ? 3 : 7),
        targetValue: dto.targetValue,
        unit: dto.unit,
      },
    });
  }

  async update(userId: string, id: string, dto: UpdateHabitDto) {
    await this.findOne(userId, id);
    return this.prisma.habit.update({
      where: { id },
      data: {
        name: dto.name,
        category: dto.category,
        frequency: dto.frequency,
        targetPerWeek: dto.targetPerWeek,
        targetValue: dto.targetValue,
        unit: dto.unit,
        active: dto.active,
      },
    });
  }

  async remove(userId: string, id: string) {
    await this.findOne(userId, id);
    await this.prisma.habit.update({
      where: { id },
      data: { active: false },
    });
    return { ok: true };
  }

  async today(userId: string) {
    const today = startOfDayUTC();
    const habits = await this.prisma.habit.findMany({
      where: { userId, active: true },
      include: {
        checkIns: {
          where: { date: today },
          take: 1,
        },
      },
      orderBy: { createdAt: 'asc' },
    });

    return habits.map((h) => ({
      ...h,
      todayStatus: h.checkIns[0]?.status ?? null,
      checkIns: undefined,
    }));
  }

  async getStats(userId: string, habitId: string) {
    const habit = await this.findOne(userId, habitId);
    const since30 = daysAgoUTC(29);
    const since7 = daysAgoUTC(6);
    const today = startOfDayUTC();

    const checkIns = await this.prisma.checkIn.findMany({
      where: {
        habitId,
        date: { gte: since30, lte: today },
      },
      orderBy: { date: 'desc' },
    });

    const consistency7 = this.consistency(checkIns, since7, today, habit.targetPerWeek, 7);
    const consistency30 = this.consistency(checkIns, since30, today, habit.targetPerWeek, 30);
    const streak = this.computeStreak(checkIns, habit.frequency);

    return {
      habitId,
      streak,
      consistency7,
      consistency30,
      doneLast7: checkIns.filter(
        (c) => c.status === CheckInStatus.DONE && c.date >= since7,
      ).length,
      doneLast30: checkIns.filter((c) => c.status === CheckInStatus.DONE).length,
    };
  }

  private consistency(
    checkIns: { date: Date; status: CheckInStatus }[],
    from: Date,
    to: Date,
    targetPerWeek: number,
    windowDays: number,
  ): number {
    const done = checkIns.filter(
      (c) => c.status === CheckInStatus.DONE && c.date >= from && c.date <= to,
    ).length;
    const expected = Math.max(1, Math.round((targetPerWeek / 7) * windowDays));
    return Math.min(100, Math.round((done / expected) * 100));
  }

  private computeStreak(
    checkIns: { date: Date; status: CheckInStatus }[],
    frequency: Frequency,
  ): number {
    const doneDates = new Set(
      checkIns
        .filter((c) => c.status === CheckInStatus.DONE)
        .map((c) => c.date.toISOString().slice(0, 10)),
    );

    let streak = 0;
    const cursor = startOfDayUTC();

    // If today not done yet, start from yesterday for streak continuity
    if (!doneDates.has(cursor.toISOString().slice(0, 10))) {
      cursor.setUTCDate(cursor.getUTCDate() - 1);
    }

    if (frequency === Frequency.DAILY) {
      while (doneDates.has(cursor.toISOString().slice(0, 10))) {
        streak += 1;
        cursor.setUTCDate(cursor.getUTCDate() - 1);
      }
      return streak;
    }

    // Weekly: count consecutive weeks with at least one DONE
    for (let i = 0; i < 52; i++) {
      const weekStart = new Date(cursor);
      weekStart.setUTCDate(weekStart.getUTCDate() - weekStart.getUTCDay() + 1);
      const weekEnd = new Date(weekStart);
      weekEnd.setUTCDate(weekEnd.getUTCDate() + 6);
      let hit = false;
      const d = new Date(weekStart);
      while (d <= weekEnd) {
        if (doneDates.has(d.toISOString().slice(0, 10))) {
          hit = true;
          break;
        }
        d.setUTCDate(d.getUTCDate() + 1);
      }
      if (!hit) break;
      streak += 1;
      cursor.setUTCDate(cursor.getUTCDate() - 7);
    }
    return streak;
  }

  assertOwnership(userId: string, habitUserId: string) {
    if (userId !== habitUserId) {
      throw new ForbiddenException();
    }
  }
}
