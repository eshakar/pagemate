import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsInt, IsTimeZone, Max, Min } from 'class-validator';
import { IfProvided } from '../common/validation';
import { LANGUAGES, type Language, type UserDocument } from './user.schema';

export class UpdateUserDto {
  @ApiPropertyOptional({ enum: LANGUAGES })
  @IfProvided()
  @IsIn(LANGUAGES)
  preferredLanguage?: Language;

  @ApiPropertyOptional({ minimum: 1, maximum: 240 })
  @IfProvided()
  @IsInt()
  @Min(1)
  @Max(240)
  dailyGoalMinutes?: number;

  @ApiPropertyOptional({ minimum: 1, maximum: 365 })
  @IfProvided()
  @IsInt()
  @Min(1)
  @Max(365)
  yearlyBookGoal?: number;

  @ApiPropertyOptional({ example: 'Asia/Kolkata' })
  @IfProvided()
  @IsTimeZone()
  timezone?: string;
}

/** What the API returns for a user. Never includes the password hash. */
export class UserDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  email: string;

  @ApiProperty({ enum: LANGUAGES })
  preferredLanguage: Language;

  @ApiProperty()
  dailyGoalMinutes: number;

  @ApiProperty({ type: Number, nullable: true, description: 'Null until onboarding is done' })
  yearlyBookGoal: number | null;

  @ApiProperty()
  timezone: string;

  @ApiProperty()
  createdAt: Date;

  static from(this: void, user: UserDocument): UserDto {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      preferredLanguage: user.preferredLanguage,
      dailyGoalMinutes: user.dailyGoalMinutes,
      yearlyBookGoal: user.yearlyBookGoal,
      timezone: user.timezone,
      createdAt: user.createdAt,
    };
  }
}
