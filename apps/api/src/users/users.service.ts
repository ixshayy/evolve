import { Injectable, NotFoundException } from '@nestjs/common';
import { Frequency } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateUserDto } from './dto/update-user.dto';
import { CompleteOnboardingDto } from './dto/complete-onboarding.dto';

const STARTER_HABITS: Record<
  string,
  { name: string; category: string; frequency: Frequency; targetPerWeek: number; targetValue?: number; unit?: string }[]
> = {
  health: [
    { name: 'Drink water', category: 'health', frequency: Frequency.DAILY, targetPerWeek: 7, targetValue: 8, unit: 'glasses' },
    { name: 'Move for 20 minutes', category: 'health', frequency: Frequency.DAILY, targetPerWeek: 5 },
  ],
  mind: [
    { name: 'Meditate', category: 'mind', frequency: Frequency.DAILY, targetPerWeek: 5, targetValue: 5, unit: 'min' },
    { name: 'Read', category: 'mind', frequency: Frequency.DAILY, targetPerWeek: 5, targetValue: 10, unit: 'pages' },
  ],
  sleep: [
    { name: 'Wind down before bed', category: 'sleep', frequency: Frequency.DAILY, targetPerWeek: 7 },
    { name: 'Consistent bedtime', category: 'sleep', frequency: Frequency.DAILY, targetPerWeek: 7 },
  ],
  focus: [
    { name: 'Deep work block', category: 'focus', frequency: Frequency.DAILY, targetPerWeek: 5, targetValue: 45, unit: 'min' },
    { name: 'Plan tomorrow tonight', category: 'focus', frequency: Frequency.DAILY, targetPerWeek: 5 },
  ],
};

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        name: true,
        timezone: true,
        weekStartsOn: true,
        onboarded: true,
        createdAt: true,
      },
    });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async update(id: string, dto: UpdateUserDto) {
    return this.prisma.user.update({
      where: { id },
      data: {
        name: dto.name,
        timezone: dto.timezone,
        weekStartsOn: dto.weekStartsOn,
      },
      select: {
        id: true,
        email: true,
        name: true,
        timezone: true,
        weekStartsOn: true,
        onboarded: true,
      },
    });
  }

  async completeOnboarding(userId: string, dto: CompleteOnboardingDto) {
    const habitsToCreate = dto.categories
      .flatMap((cat) => STARTER_HABITS[cat] ?? [])
      .slice(0, 5);

    await this.prisma.$transaction(async (tx) => {
      if (habitsToCreate.length > 0) {
        await tx.habit.createMany({
          data: habitsToCreate.map((h) => ({
            userId,
            name: h.name,
            category: h.category,
            frequency: h.frequency,
            targetPerWeek: h.targetPerWeek,
            targetValue: h.targetValue,
            unit: h.unit,
          })),
        });
      }
      await tx.user.update({
        where: { id: userId },
        data: { onboarded: true, name: dto.name ?? undefined },
      });
    });

    return this.findById(userId);
  }
}
