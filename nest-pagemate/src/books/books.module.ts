import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ChatMessage, ChatMessageSchema } from '../companion/chat-message.schema';
import { Recap, RecapSchema } from '../companion/recap.schema';
import { ArchiveService } from './archive.service';
import { Book, BookSchema } from './book.schema';
import { BooksController } from './books.controller';
import { BooksService } from './books.service';
import { GoogleBooksService } from './google-books.service';
import { NewsService } from './news.service';
import { OpenLibraryService } from './open-library.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Book.name, schema: BookSchema },
      { name: Recap.name, schema: RecapSchema },
      { name: ChatMessage.name, schema: ChatMessageSchema },
    ]),
  ],
  controllers: [BooksController],
  providers: [BooksService, OpenLibraryService, ArchiveService, GoogleBooksService, NewsService],
  exports: [BooksService, MongooseModule],
})
export class BooksModule {}
