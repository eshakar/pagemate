import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsString,
  IsUrl,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { IfProvided, Trim } from '../common/validation';
import {
  BOOK_KINDS,
  BOOK_STATUSES,
  type BookDocument,
  type BookKind,
  type BookStatus,
} from './book.schema';

export const MAX_PAGES = 20_000;

export class CreateBookDto {
  @ApiProperty({ example: 'Pather Panchali' })
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(300)
  title: string;

  @ApiProperty({ example: 'Bibhutibhushan Bandyopadhyay' })
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(300)
  author: string;

  @ApiProperty({ minimum: 1, maximum: MAX_PAGES })
  @IsInt()
  @Min(1)
  @Max(MAX_PAGES)
  totalPages: number;

  @ApiProperty({ enum: BOOK_STATUSES })
  @IsIn(BOOK_STATUSES)
  status: BookStatus;

  @ApiPropertyOptional({ description: 'An https image address' })
  @IfProvided()
  @IsUrl({ protocols: ['https'], require_protocol: true })
  @MaxLength(1000)
  coverUrl?: string;
}

export class CreateNewspaperDto {
  @ApiProperty({ example: 'The Hindu' })
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(300)
  title: string;
}

/** `skipNullProperties: false` makes an explicit null fail validation instead of being saved. */
export class UpdateBookDto extends PartialType(CreateBookDto, { skipNullProperties: false }) {}

export class UpdateProgressDto {
  @ApiProperty({ minimum: 0, description: 'The last page finishes the book' })
  @IsInt()
  @Min(0)
  currentPage: number;
}

export class ListBooksQuery {
  @ApiPropertyOptional({ enum: BOOK_STATUSES })
  @IfProvided()
  @IsIn(BOOK_STATUSES)
  status?: BookStatus;
}

export class SearchBooksQuery {
  /** Open Library rejects anything shorter. */
  @ApiProperty({ minLength: 3, example: 'pather panchali' })
  @Trim()
  @IsString()
  @MinLength(3)
  @MaxLength(200)
  q: string;
}

export class BookDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ enum: BOOK_KINDS, description: 'A newspaper has no author and 0 pages' })
  kind: BookKind;

  @ApiProperty()
  title: string;

  @ApiProperty()
  author: string;

  @ApiProperty({ type: String, nullable: true })
  coverUrl: string | null;

  @ApiProperty()
  totalPages: number;

  @ApiProperty()
  currentPage: number;

  @ApiProperty({ enum: BOOK_STATUSES })
  status: BookStatus;

  @ApiProperty({ type: Date, nullable: true })
  startedAt: Date | null;

  @ApiProperty({ type: Date, nullable: true })
  finishedAt: Date | null;

  static from(this: void, book: BookDocument): BookDto {
    return {
      id: book.id,
      kind: book.kind,
      title: book.title,
      author: book.author,
      coverUrl: book.coverUrl,
      totalPages: book.totalPages,
      currentPage: book.currentPage,
      status: book.status,
      startedAt: book.startedAt,
      finishedAt: book.finishedAt,
    };
  }
}

/** A search hit. Open Library does not know every author, cover or page count. */
export class BookSearchResultDto {
  @ApiProperty({ description: 'Open Library work key' })
  key: string;

  @ApiProperty()
  title: string;

  @ApiProperty({ type: String, nullable: true })
  author: string | null;

  @ApiProperty({ type: String, nullable: true })
  coverUrl: string | null;

  @ApiProperty({ type: Number, nullable: true, description: 'Median over all editions' })
  totalPages: number | null;
}
