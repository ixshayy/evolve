import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { RecommendationsService } from '../recommendations/recommendations.service';

@Injectable()
export class SchedulerService {
  private readonly logger = new Logger(SchedulerService.name);

  constructor(private readonly recommendations: RecommendationsService) {}

  @Cron(CronExpression.EVERY_WEEK)
  async handleWeeklyRecommendations() {
    this.logger.log('Generating weekly recommendation packs...');
    const result = await this.recommendations.generateForAllUsers();
    this.logger.log(`Generated packs for ${result.generatedFor} users`);
  }
}
