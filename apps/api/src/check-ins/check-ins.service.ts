import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { HabitsService } from '../habits/habits.service';
import { CreateCheckInDto } from './dto/create-check-in.dto';

function parseDate(input?: string): Date {
  if (input) {
    const [y, m, d] = input.split('-').map(Number);
    return new Date(Date.UTC(y, m - 1, d));
  }
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

@Injectable()
export class CheckInsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly habitsService: HabitsService,
  ) {}

  async create(userId: string, habitId: string, dto: CreateCheckInDto) {
    await this.habitsService.findOne(userId, habitId);
    const date = parseDate(dto.date);

    return this.prisma.checkIn.upsert({
      where: {
        habitId_date: { habitId, date },
      },
      create: {
        habitId,
        date,
        status: dto.status,
        note: dto.note,
      },
      update: {
        status: dto.status,
        note: dto.note,
      },
    });
  }

  async listForUser(userId: string, from?: string, to?: string) {
    const fromDate = from ? parseDate(from) : undefined;
    const toDate = to ? parseDate(to) : undefined;

    return this.prisma.checkIn.findMany({
      where: {
        habit: { userId },
        ...(fromDate || toDate
          ? {
              date: {
                ...(fromDate ? { gte: fromDate } : {}),
                ...(toDate ? { lte: toDate } : {}),
              },
            }
          : {}),
      },
      include: {
        habit: { select: { id: true, name: true, category: true } },
      },
      orderBy: { date: 'desc' },
    });
  }
}
