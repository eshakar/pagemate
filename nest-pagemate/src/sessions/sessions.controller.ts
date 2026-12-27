import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import { ParseObjectIdPipe } from '@nestjs/mongoose';
import {
  ApiConflictResponse,
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { Types } from 'mongoose';
import { CurrentUser } from '../auth/auth.decorators';
import { BookDto } from '../books/book.dto';
import { UsersService } from '../users/users.service';
import { EndedSessionDto, EndSessionDto, SessionDto, StartSessionDto } from './session.dto';
import { SessionsService } from './sessions.service';

@ApiTags('sessions')
@ApiCookieAuth()
@Controller('sessions')
export class SessionsController {
  constructor(
    private readonly sessions: SessionsService,
    private readonly users: UsersService,
  ) {}

  @Post('start')
  @ApiCreatedResponse({ type: SessionDto, description: 'A wishlist book moves to Reading' })
  @ApiNotFoundResponse({ description: 'Book not found' })
  @ApiConflictResponse({ description: 'The book is already finished' })
  async start(@CurrentUser() userId: string, @Body() dto: StartSessionDto): Promise<SessionDto> {
    return SessionDto.from(await this.sessions.start(userId, dto.bookId));
  }

  @Post(':id/end')
  @HttpCode(HttpStatus.OK)
  @ApiParam({ name: 'id', type: String })
  @ApiOkResponse({ type: EndedSessionDto, description: 'Also updates the book and the streak' })
  @ApiNotFoundResponse()
  async end(
    @CurrentUser() userId: string,
    @Param('id', ParseObjectIdPipe) id: Types.ObjectId,
    @Body() dto: EndSessionDto,
  ): Promise<EndedSessionDto> {
    const user = await this.users.findById(userId);
    if (!user) throw new UnauthorizedException();

    const { session, book } = await this.sessions.end(userId, id, dto);
    return {
      session: SessionDto.from(session),
      book: BookDto.from(book),
      streak: await this.sessions.getStreak(userId, user.timezone),
    };
  }
}
