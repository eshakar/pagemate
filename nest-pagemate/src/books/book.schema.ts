import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { type HydratedDocument, SchemaTypes, type Types } from 'mongoose';

export const BOOK_STATUSES = ['reading', 'finished', 'wishlist'] as const;
export type BookStatus = (typeof BOOK_STATUSES)[number];

export const BOOK_KINDS = ['book', 'newspaper'] as const;
export type BookKind = (typeof BOOK_KINDS)[number];

/**
 * Something to read. A newspaper is always "reading": it has no author and 0 pages, so it cannot
 * be finished, but its sessions count towards the streak like those of a book.
 */
@Schema({ timestamps: true })
export class Book {
  @Prop({ type: SchemaTypes.ObjectId, required: true })
  userId: Types.ObjectId;

  @Prop({ type: String, enum: BOOK_KINDS, default: 'book' })
  kind: BookKind;

  @Prop({ required: true, trim: true })
  title: string;

  @Prop({ default: '', trim: true })
  author: string;

  @Prop({ type: String, default: null })
  coverUrl: string | null;

  @Prop({ required: true })
  totalPages: number;

  @Prop({ default: 0 })
  currentPage: number;

  @Prop({ type: String, enum: BOOK_STATUSES, required: true })
  status: BookStatus;

  @Prop({ type: Date, default: null })
  startedAt: Date | null;

  @Prop({ type: Date, default: null })
  finishedAt: Date | null;

  createdAt: Date;
  updatedAt: Date;
}

export type BookDocument = HydratedDocument<Book>;
export const BookSchema = SchemaFactory.createForClass(Book);

// The library lists one user's books of one status, most recently changed first.
BookSchema.index({ userId: 1, status: 1, updatedAt: -1 });
