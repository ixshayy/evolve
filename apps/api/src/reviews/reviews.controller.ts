import { Controller, Get, UseGuards, Request } from '@nestjs/common';
import { ReviewsService } from './reviews.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('reviews')
@UseGuards(JwtAuthGuard)
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @Get('weekly')
  weekly(@Request() req: { user: { userId: string } }) {
    return this.reviewsService.weekly(req.user.userId);
  }

  @Get('monthly')
  monthly(@Request() req: { user: { userId: string } }) {
    return this.reviewsService.monthly(req.user.userId);
  }
}
