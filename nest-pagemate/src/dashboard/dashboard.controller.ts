import { Controller, Get, UnauthorizedException } from '@nestjs/common';
import { ApiCookieAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/auth.decorators';
import { BookDto } from '../books/book.dto';
import { BooksService } from '../books/books.service';
import { localDay } from '../common/local-day';
import { SessionsService } from '../sessions/sessions.service';
import type { UserDocument } from '../users/user.schema';
import { UsersService } from '../users/users.service';
import { DashboardDto, GoalDto } from './dashboard.dto';
import { goalStatus } from './goal';

@ApiTags('dashboard')
@ApiCookieAuth()
@Controller('dashboard')
export class DashboardController {
  constructor(
    private readonly users: UsersService,
    private readonly books: BooksService,
    private readonly sessions: SessionsService,
  ) {}

  /** Everything the home screen needs in one request. */
  @Get()
  @ApiOkResponse({ type: DashboardDto })
  async get(@CurrentUser() userId: string): Promise<DashboardDto> {
    const user = await this.users.findById(userId);
    if (!user) throw new UnauthorizedException();

    const [book, streak, goal] = await Promise.all([
      this.books.suggest(userId),
      this.sessions.getStreak(userId, user.timezone),
      this.getGoal(user),
    ]);
    return { todaysBook: book && BookDto.from(book), streak, goal };
  }

  private async getGoal(user: UserDocument): Promise<GoalDto | null> {
    const { yearlyBookGoal: target, timezone } = user;
    if (target === null) return null;

    const today = localDay(new Date(), timezone);
    const year = Number(today.slice(0, 4));
    const finished = await this.books.countFinishedIn(user.id, year, timezone);
    const joinedOn = localDay(user.createdAt, timezone);
    return { year, target, finished, status: goalStatus({ target, finished, joinedOn, today }) };
  }
}
