import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ParseObjectIdPipe } from '@nestjs/mongoose';
import {
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiParam,
  ApiServiceUnavailableResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Types } from 'mongoose';
import { CurrentUser } from '../auth/auth.decorators';
import { ArchiveService } from './archive.service';
import {
  BookDto,
  BookSearchResultDto,
  CreateBookDto,
  CreateNewspaperDto,
  ListBooksQuery,
  SearchBooksQuery,
  UpdateBookDto,
  UpdateProgressDto,
} from './book.dto';
import { BooksService } from './books.service';
import { GoogleBooksService } from './google-books.service';
import { NEWS_FEEDS } from './news-feeds';
import { NewsService } from './news.service';
import { OpenLibraryService } from './open-library.service';
import { EditionDto, NewsDto } from './reading.dto';

@ApiTags('books')
@ApiCookieAuth()
@Controller('books')
export class BooksController {
  constructor(
    private readonly books: BooksService,
    private readonly openLibrary: OpenLibraryService,
    private readonly archive: ArchiveService,
    private readonly googleBooks: GoogleBooksService,
    private readonly news: NewsService,
  ) {}

  @Post()
  @ApiCreatedResponse({ type: BookDto })
  async create(@CurrentUser() userId: string, @Body() dto: CreateBookDto): Promise<BookDto> {
    return BookDto.from(await this.books.create(userId, dto));
  }

  @Post('newspapers')
  @ApiCreatedResponse({ type: BookDto, description: 'Goes straight to Reading' })
  async createNewspaper(
    @CurrentUser() userId: string,
    @Body() { title }: CreateNewspaperDto,
  ): Promise<BookDto> {
    return BookDto.from(await this.books.createNewspaper(userId, title));
  }

  @Get()
  @ApiOkResponse({ type: [BookDto], description: 'Most recently changed first' })
  async list(@CurrentUser() userId: string, @Query() query: ListBooksQuery): Promise<BookDto[]> {
    return (await this.books.list(userId, query.status)).map(BookDto.from);
  }

  /** Must stay above `:id`, or "search" would be read as a book id. */
  @Get('search')
  @ApiOkResponse({ type: [BookSearchResultDto], description: 'Matches from Open Library' })
  @ApiServiceUnavailableResponse({ description: 'Open Library is down or slow' })
  search(@Query() { q }: SearchBooksQuery): Promise<BookSearchResultDto[]> {
    return this.openLibrary.search(q);
  }

  /** Also above `:id`. */
  @Get('newspapers')
  @ApiOkResponse({ type: [String], description: 'Names of the newspapers to read in the app' })
  newspapers(): string[] {
    return NEWS_FEEDS.map(({ name }) => name);
  }

  @Get(':id/editions')
  @ApiParam({ name: 'id', type: String })
  @ApiOkResponse({ type: [EditionDto], description: 'Free scans, or else previews' })
  @ApiNotFoundResponse()
  @ApiServiceUnavailableResponse()
  async editions(
    @CurrentUser() userId: string,
    @Param('id', ParseObjectIdPipe) id: Types.ObjectId,
  ): Promise<EditionDto[]> {
    const { kind, title, author } = await this.books.get(userId, id);
    if (kind === 'newspaper') throw new BadRequestException('A newspaper has no editions');
    const scans = await this.archive.findEditions(title, author);
    return scans.length > 0 ? scans : this.googleBooks.findPreviews(title, author);
  }

  @Get(':id/articles')
  @ApiParam({ name: 'id', type: String })
  @ApiOkResponse({ type: NewsDto, description: 'The latest articles of a newspaper' })
  @ApiNotFoundResponse({ description: 'Not in the library, or a newspaper without a feed' })
  @ApiServiceUnavailableResponse()
  async articles(
    @CurrentUser() userId: string,
    @Param('id', ParseObjectIdPipe) id: Types.ObjectId,
  ): Promise<NewsDto> {
    const { kind, title } = await this.books.get(userId, id);
    if (kind !== 'newspaper') throw new BadRequestException('A book has no articles');
    return this.news.read(title);
  }

  @Get(':id')
  @ApiParam({ name: 'id', type: String })
  @ApiOkResponse({ type: BookDto })
  @ApiNotFoundResponse()
  async get(
    @CurrentUser() userId: string,
    @Param('id', ParseObjectIdPipe) id: Types.ObjectId,
  ): Promise<BookDto> {
    return BookDto.from(await this.books.get(userId, id));
  }

  @Patch(':id')
  @ApiParam({ name: 'id', type: String })
  @ApiOkResponse({ type: BookDto })
  @ApiNotFoundResponse()
  async update(
    @CurrentUser() userId: string,
    @Param('id', ParseObjectIdPipe) id: Types.ObjectId,
    @Body() dto: UpdateBookDto,
  ): Promise<BookDto> {
    return BookDto.from(await this.books.update(userId, id, dto));
  }

  @Patch(':id/progress')
  @ApiParam({ name: 'id', type: String })
  @ApiOkResponse({ type: BookDto })
  @ApiNotFoundResponse()
  async updateProgress(
    @CurrentUser() userId: string,
    @Param('id', ParseObjectIdPipe) id: Types.ObjectId,
    @Body() { currentPage }: UpdateProgressDto,
  ): Promise<BookDto> {
    return BookDto.from(await this.books.updateProgress(userId, id, currentPage));
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiParam({ name: 'id', type: String })
  @ApiNoContentResponse()
  @ApiNotFoundResponse()
  remove(
    @CurrentUser() userId: string,
    @Param('id', ParseObjectIdPipe) id: Types.ObjectId,
  ): Promise<void> {
    return this.books.remove(userId, id);
  }
}
