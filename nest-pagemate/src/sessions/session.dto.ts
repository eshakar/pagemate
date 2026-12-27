import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsMongoId, IsString, MaxLength, Min } from 'class-validator';
import { BookDto } from '../books/book.dto';
import { IfProvided, Trim } from '../common/validation';
import type { ReadingSessionDocument } from './reading-session.schema';
import type { Streak } from './streak';

export class StartSessionDto {
  @ApiProperty()
  @IsMongoId()
  bookId: string;
}

export class EndSessionDto {
  @ApiPropertyOptional({ minimum: 0, description: 'Needed for a book, not for a newspaper' })
  @IfProvided()
  @IsInt()
  @Min(0)
  endPage?: number;

  @ApiProperty({
    minimum: 0,
    description: 'Seconds spent reading, without pauses. Capped at the time since the start.',
  })
  @IsInt()
  @Min(0)
  activeSeconds: number;

  @ApiPropertyOptional({ maxLength: 2000 })
  @IfProvided()
  @Trim()
  @IsString()
  @MaxLength(2000)
  notes?: string;
}

export class SessionDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  bookId: string;

  @ApiProperty()
  startedAt: Date;

  @ApiProperty({ type: Date, nullable: true })
  endedAt: Date | null;

  @ApiProperty()
  durationMinutes: number;

  @ApiProperty()
  startPage: number;

  @ApiProperty({ type: Number, nullable: true })
  endPage: number | null;

  @ApiProperty({ type: String, nullable: true })
  notes: string | null;

  static from(this: void, session: ReadingSessionDocument): SessionDto {
    return {
      id: session.id,
      bookId: session.bookId.toString(),
      startedAt: session.startedAt,
      endedAt: session.endedAt,
      durationMinutes: session.durationMinutes,
      startPage: session.startPage,
      endPage: session.endPage,
      notes: session.notes,
    };
  }
}

export class StreakDto implements Streak {
  @ApiProperty({ description: 'Days in a row. Kept until a full day is missed.' })
  currentStreak: number;

  @ApiProperty()
  longestStreak: number;

  @ApiProperty({ type: String, nullable: true, example: '2027-01-31' })
  lastReadDate: string | null;

  @ApiProperty({ description: 'Whether today already counts' })
  readToday: boolean;
}

export class EndedSessionDto {
  @ApiProperty({ type: SessionDto })
  session: SessionDto;

  @ApiProperty({ type: BookDto })
  book: BookDto;

  @ApiProperty({ type: StreakDto })
  streak: StreakDto;
}
