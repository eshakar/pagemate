import { Module } from '@nestjs/common';
import { BooksModule } from '../books/books.module';
import { SessionsModule } from '../sessions/sessions.module';
import { UsersModule } from '../users/users.module';
import { DashboardController } from './dashboard.controller';

@Module({
  imports: [BooksModule, SessionsModule, UsersModule],
  controllers: [DashboardController],
})
export class DashboardModule {}
