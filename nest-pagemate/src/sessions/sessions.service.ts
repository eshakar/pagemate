import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { type Model, Types } from 'mongoose';
import type { BookDocument } from '../books/book.schema';
import { BooksService } from '../books/books.service';
import { localDay } from '../common/local-day';
import { ReadingSession, type ReadingSessionDocument } from './reading-session.schema';
import type { EndSessionDto, StreakDto } from './session.dto';
import { computeStreak } from './streak';

/** A day counts towards the streak from this much reading in total. */
const MIN_MINUTES_PER_DAY = 1;
const RECENT_SESSIONS = 10;

@Injectable()
export class SessionsService {
  constructor(
    @InjectModel(ReadingSession.name) private readonly sessions: Model<ReadingSession>,
    private readonly books: BooksService,
  ) {}

  async start(userId: string, bookId: string): Promise<ReadingSessionDocument> {
    const id = new Types.ObjectId(bookId);
    const book = await this.books.get(userId, id);
    if (book.status === 'finished') {
      throw new ConflictException('You have finished this book. Choose "Read again" first.');
    }
    if (book.status === 'wishlist') await this.books.update(userId, id, { status: 'reading' });

    return this.sessions.create({
      userId,
      bookId: id,
      startedAt: new Date(),
      startPage: book.currentPage,
    });
  }

  /**
   * Saves the session and moves the bookmark. Ending the same session twice changes nothing,
   * so a client that lost the first answer can safely try again.
   */
  async end(
    userId: string,
    id: Types.ObjectId,
    { endPage, activeSeconds, notes }: EndSessionDto,
  ): Promise<{ session: ReadingSessionDocument; book: BookDocument }> {
    const session = await this.sessions.findOne({ _id: id, userId }).exec();
    if (!session) {
      throw new NotFoundException('Session not found. Unfinished sessions are kept for a day.');
    }
    const book = await this.books.get(userId, session.bookId);
    if (session.endedAt) return { session, book };
    const isNewspaper = book.kind === 'newspaper';
    if (!isNewspaper && endPage === undefined) {
      throw new BadRequestException('endPage is needed for a book');
    }
    if (endPage !== undefined && endPage > book.totalPages) {
      throw new BadRequestException(`This book has ${book.totalPages} pages`);
    }

    const endedAt = new Date();
    const elapsedSeconds = (endedAt.getTime() - session.startedAt.getTime()) / 1000;
    const durationMinutes = Math.min(activeSeconds, elapsedSeconds) / 60;

    // The endedAt filter lets only one of two simultaneous requests through.
    const ended = await this.sessions
      .findOneAndUpdate(
        { _id: id, userId, endedAt: null },
        { endedAt, durationMinutes, endPage: endPage ?? null, notes: notes || null },
        { returnDocument: 'after' },
      )
      .exec();
    if (!ended) return this.end(userId, id, { endPage, activeSeconds, notes });

    return {
      session: ended,
      book:
        endPage === undefined || isNewspaper
          ? book
          : await this.books.updateProgress(userId, session.bookId, endPage),
    };
  }

  /** The newest finished sessions of a book, without those that went past the current page. */
  recentFor({ userId, _id, currentPage }: BookDocument): Promise<ReadingSessionDocument[]> {
    return this.sessions
      .find({ userId, bookId: _id, endedAt: { $ne: null }, endPage: { $lte: currentPage } })
      .sort({ startedAt: -1 })
      .limit(RECENT_SESSIONS)
      .exec();
  }

  /**
   * The streak is worked out from the sessions each time instead of being stored. It can then
   * never disagree with them, needs no nightly reset, and follows a change of timezone.
   */
  async getStreak(userId: string, timezone: string, now = new Date()): Promise<StreakDto> {
    const days = await this.sessions.aggregate<{ _id: string }>([
      { $match: { userId: new Types.ObjectId(userId), endedAt: { $ne: null } } },
      {
        $group: {
          // A session belongs to the day it started, also when it runs past midnight.
          _id: { $dateToString: { date: '$startedAt', format: '%Y-%m-%d', timezone } },
          minutes: { $sum: '$durationMinutes' },
        },
      },
      { $match: { minutes: { $gte: MIN_MINUTES_PER_DAY } } },
      { $sort: { _id: 1 } },
    ]);

    const today = localDay(now, timezone);
    const streak = computeStreak(
      days.map((day) => day._id),
      today,
    );
    return { ...streak, readToday: streak.lastReadDate === today };
  }
}
