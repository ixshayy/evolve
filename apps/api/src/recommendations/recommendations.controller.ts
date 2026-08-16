import {
  Controller,
  Get,
  Post,
  Param,
  UseGuards,
  Request,
} from '@nestjs/common';
import { RecommendationsService } from './recommendations.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('recommendations')
@UseGuards(JwtAuthGuard)
export class RecommendationsController {
  constructor(private readonly recommendationsService: RecommendationsService) {}

  @Get('current')
  current(@Request() req: { user: { userId: string } }) {
    return this.recommendationsService.getCurrent(req.user.userId);
  }

  @Post('generate')
  generate(@Request() req: { user: { userId: string } }) {
    return this.recommendationsService.generateForUser(req.user.userId);
  }

  @Post(':id/accept')
  accept(
    @Request() req: { user: { userId: string } },
    @Param('id') id: string,
  ) {
    return this.recommendationsService.accept(req.user.userId, id);
  }

  @Post(':id/dismiss')
  dismiss(
    @Request() req: { user: { userId: string } },
    @Param('id') id: string,
  ) {
    return this.recommendationsService.dismiss(req.user.userId, id);
  }

  @Post(':id/snooze')
  snooze(
    @Request() req: { user: { userId: string } },
    @Param('id') id: string,
  ) {
    return this.recommendationsService.snooze(req.user.userId, id);
  }
}
