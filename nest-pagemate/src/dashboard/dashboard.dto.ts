import { ApiProperty } from '@nestjs/swagger';
import { BookDto } from '../books/book.dto';
import { StreakDto } from '../sessions/session.dto';
import { GOAL_STATUSES, type GoalStatus } from './goal';

export class GoalDto {
  @ApiProperty({ example: 2027 })
  year: number;

  @ApiProperty()
  target: number;

  @ApiProperty({ description: 'Books finished this year' })
  finished: number;

  @ApiProperty({ enum: GOAL_STATUSES })
  status: GoalStatus;
}

export class DashboardDto {
  @ApiProperty({
    type: BookDto,
    nullable: true,
    description: 'The book being read, or else the newest one on the wishlist',
  })
  todaysBook: BookDto | null;

  @ApiProperty({ type: StreakDto })
  streak: StreakDto;

  @ApiProperty({ type: GoalDto, nullable: true, description: 'Null until onboarding is done' })
  goal: GoalDto | null;
}
