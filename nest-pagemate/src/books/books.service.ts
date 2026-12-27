import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model, Types } from 'mongoose';
import { ChatMessage } from '../companion/chat-message.schema';
import { Recap } from '../companion/recap.schema';
import type { CreateBookDto, UpdateBookDto } from './book.dto';
import { type BookState, changePage, changeStatus, changeTotalPages } from './book-progress';
import { Book, type BookDocument, type BookStatus } from './book.schema';

/** Every method takes the user's id, so nobody can reach another user's books. */
@Injectable()
export class BooksService {
  constructor(
    @InjectModel(Book.name) private readonly books: Model<Book>,
    @InjectModel(Recap.name) private readonly recaps: Model<Recap>,
    @InjectModel(ChatMessage.name) private readonly messages: Model<ChatMessage>,
  ) {}

  create(userId: string, { status, ...details }: CreateBookDto): Promise<BookDocument> {
    const wished: BookState = {
      status: 'wishlist',
      totalPages: details.totalPages,
      currentPage: 0,
      startedAt: null,
      finishedAt: null,
    };
    return this.books.create({ ...details, ...changeStatus(wished, status, new Date()), userId });
  }

  createNewspaper(userId: string, title: string): Promise<BookDocument> {
    return this.books.create({
      userId,
      kind: 'newspaper',
      title,
      totalPages: 0,
      status: 'reading',
      startedAt: new Date(),
    });
  }

  list(userId: string, status?: BookStatus): Promise<BookDocument[]> {
    return this.books
      .find({ userId, ...(status && { status }) })
      .sort({ updatedAt: -1 })
      .exec();
  }

  /** The book being read, or else the newest one on the wishlist. Never a newspaper. */
  async suggest(userId: string): Promise<BookDocument | null> {
    const newest = (status: BookStatus) =>
      this.books
        .findOne({ userId, status, kind: { $ne: 'newspaper' } })
        .sort({ updatedAt: -1 })
        .exec();
    return (await newest('reading')) ?? (await newest('wishlist'));
  }

  countFinishedIn(userId: string, year: number, timezone: string): Promise<number> {
    const finishedYear = { $year: { date: '$finishedAt', timezone } };
    return this.books
      .countDocuments({ userId, status: 'finished', $expr: { $eq: [finishedYear, year] } })
      .exec();
  }

  async get(userId: string, id: Types.ObjectId): Promise<BookDocument> {
    const book = await this.books.findOne({ _id: id, userId }).exec();
    if (!book) throw new NotFoundException('Book not found');
    return book;
  }

  async update(
    userId: string,
    id: Types.ObjectId,
    { status, totalPages, ...details }: UpdateBookDto,
  ): Promise<BookDocument> {
    const book = await this.get(userId, id);
    const isMoreThanTitle = [status, totalPages, details.author, details.coverUrl].some(
      (value) => value !== undefined,
    );
    if (book.kind === 'newspaper' && isMoreThanTitle) {
      throw new BadRequestException('A newspaper only has a name');
    }

    if (totalPages !== undefined) {
      if (book.status === 'reading' && totalPages <= book.currentPage) {
        throw new BadRequestException(
          `You are on page ${book.currentPage}, so the book must have more pages than that`,
        );
      }
      book.set(changeTotalPages(stateOf(book), totalPages));
    }
    if (status !== undefined) book.set(changeStatus(stateOf(book), status, new Date()));
    return book.set(details).save();
  }

  async updateProgress(
    userId: string,
    id: Types.ObjectId,
    currentPage: number,
  ): Promise<BookDocument> {
    const book = await this.get(userId, id);
    if (book.kind === 'newspaper') throw new BadRequestException('A newspaper has no pages');
    if (currentPage > book.totalPages) {
      throw new BadRequestException(`This book has ${book.totalPages} pages`);
    }
    return book.set(changePage(stateOf(book), currentPage, new Date())).save();
  }

  /** Also deletes its recaps and chat. The sessions stay, because they carry the streak. */
  async remove(userId: string, id: Types.ObjectId): Promise<void> {
    const { deletedCount } = await this.books.deleteOne({ _id: id, userId });
    if (deletedCount === 0) throw new NotFoundException('Book not found');
    await Promise.all([
      this.recaps.deleteMany({ userId, bookId: id }),
      this.messages.deleteMany({ userId, bookId: id }),
    ]);
  }
}

function stateOf(book: BookDocument): BookState {
  const { status, currentPage, totalPages, startedAt, finishedAt } = book;
  return { status, currentPage, totalPages, startedAt, finishedAt };
}
