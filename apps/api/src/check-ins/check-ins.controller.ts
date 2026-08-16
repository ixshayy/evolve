import {
  Controller,
  Post,
  Body,
  Param,
  UseGuards,
  Request,
  Get,
  Query,
} from '@nestjs/common';
import { CheckInsService } from './check-ins.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateCheckInDto } from './dto/create-check-in.dto';

@Controller()
@UseGuards(JwtAuthGuard)
export class CheckInsController {
  constructor(private readonly checkInsService: CheckInsService) {}

  @Post('habits/:id/check-ins')
  create(
    @Request() req: { user: { userId: string } },
    @Param('id') habitId: string,
    @Body() dto: CreateCheckInDto,
  ) {
    return this.checkInsService.create(req.user.userId, habitId, dto);
  }

  @Get('check-ins')
  list(
    @Request() req: { user: { userId: string } },
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.checkInsService.listForUser(req.user.userId, from, to);
  }
}
