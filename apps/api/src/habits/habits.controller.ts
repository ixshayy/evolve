import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { HabitsService } from './habits.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateHabitDto } from './dto/create-habit.dto';
import { UpdateHabitDto } from './dto/update-habit.dto';

@Controller('habits')
@UseGuards(JwtAuthGuard)
export class HabitsController {
  constructor(private readonly habitsService: HabitsService) {}

  @Get()
  findAll(
    @Request() req: { user: { userId: string } },
    @Query('active') active?: string,
  ) {
    return this.habitsService.findAll(
      req.user.userId,
      active === undefined ? undefined : active === 'true',
    );
  }

  @Get('today')
  today(@Request() req: { user: { userId: string } }) {
    return this.habitsService.today(req.user.userId);
  }

  @Get(':id')
  findOne(
    @Request() req: { user: { userId: string } },
    @Param('id') id: string,
  ) {
    return this.habitsService.findOne(req.user.userId, id);
  }

  @Get(':id/stats')
  stats(
    @Request() req: { user: { userId: string } },
    @Param('id') id: string,
  ) {
    return this.habitsService.getStats(req.user.userId, id);
  }

  @Post()
  create(
    @Request() req: { user: { userId: string } },
    @Body() dto: CreateHabitDto,
  ) {
    return this.habitsService.create(req.user.userId, dto);
  }

  @Patch(':id')
  update(
    @Request() req: { user: { userId: string } },
    @Param('id') id: string,
    @Body() dto: UpdateHabitDto,
  ) {
    return this.habitsService.update(req.user.userId, id, dto);
  }

  @Delete(':id')
  remove(
    @Request() req: { user: { userId: string } },
    @Param('id') id: string,
  ) {
    return this.habitsService.remove(req.user.userId, id);
  }
}
