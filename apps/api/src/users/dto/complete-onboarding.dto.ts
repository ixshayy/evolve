import { IsArray, IsOptional, IsString, ArrayMinSize, ArrayMaxSize } from 'class-validator';

export class CompleteOnboardingDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(4)
  @IsString({ each: true })
  categories!: string[];

  @IsOptional()
  @IsString()
  name?: string;
}
