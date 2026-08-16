import { Module } from '@nestjs/common';
import { SchedulerService } from './scheduler.service';
import { RecommendationsModule } from '../recommendations/recommendations.module';

@Module({
  imports: [RecommendationsModule],
  providers: [SchedulerService],
})
export class SchedulerModule {}
