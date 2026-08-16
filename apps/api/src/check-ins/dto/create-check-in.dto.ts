import { IsEnum, IsOptional, IsString, Matches } from 'class-validator';
import { CheckInStatus } from '@prisma/client';

export class CreateCheckInDto {
  @IsEnum(CheckInStatus)
  status!: CheckInStatus;

  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  date?: string;

  @IsOptional()
  @IsString()
  note?: string;
}
