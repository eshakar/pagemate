import { ApiProperty } from '@nestjs/swagger';
import { IsMongoId, IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { Trim } from '../common/validation';
import { hasVoice } from '../language/language.service';
import { LANGUAGES, type Language } from '../users/user.schema';
import type { ChatMessageDocument } from './chat-message.schema';
import type { RecapDocument } from './recap.schema';

export class RecapRequestDto {
  @ApiProperty()
  @IsMongoId()
  bookId: string;
}

export class AskDto {
  @ApiProperty()
  @IsMongoId()
  bookId: string;

  @ApiProperty({ maxLength: 500 })
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  question: string;
}

export class RecapDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ description: 'The recap covers the book up to this page' })
  page: number;

  @ApiProperty()
  text: string;

  @ApiProperty({ enum: LANGUAGES })
  language: Language;

  @ApiProperty({ description: 'False for languages without a voice' })
  hasAudio: boolean;

  @ApiProperty()
  createdAt: Date;

  static from(this: void, recap: RecapDocument): RecapDto {
    const { id, page, text, language, createdAt } = recap;
    return { id, page, text, language, hasAudio: hasVoice(language), createdAt };
  }
}

export class ChatMessageDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  question: string;

  @ApiProperty()
  answer: string;

  @ApiProperty()
  createdAt: Date;

  static from(this: void, message: ChatMessageDocument): ChatMessageDto {
    const { id, question, answer, createdAt } = message;
    return { id, question, answer, createdAt };
  }
}

export class CompanionDto {
  @ApiProperty({ type: RecapDto, nullable: true, description: 'The newest recap' })
  recap: RecapDto | null;

  @ApiProperty({ type: [ChatMessageDto], description: 'The newest questions, oldest first' })
  messages: ChatMessageDto[];
}
