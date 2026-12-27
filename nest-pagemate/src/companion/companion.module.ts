import { Module } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import { BooksModule } from '../books/books.module';
import { GeminiSpeechService } from '../language/gemini-speech.service';
import { LanguageService } from '../language/language.service';
import { LlmModule } from '../llm/llm.module';
import { SarvamService } from '../sarvam/sarvam.service';
import { SessionsModule } from '../sessions/sessions.module';
import { UsersModule } from '../users/users.module';
import { CompanionController } from './companion.controller';
import { CompanionService } from './companion.service';
import { COMPANION_LIMITS } from './companion-throttler.guard';

@Module({
  imports: [
    ThrottlerModule.forRoot(COMPANION_LIMITS),
    BooksModule,
    SessionsModule,
    UsersModule,
    LlmModule,
  ],
  controllers: [CompanionController],
  providers: [CompanionService, LanguageService, SarvamService, GeminiSpeechService],
})
export class CompanionModule {}
