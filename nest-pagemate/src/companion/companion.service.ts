import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model, Types } from 'mongoose';
import type { BookDocument } from '../books/book.schema';
import { BooksService } from '../books/books.service';
import { hasVoice, LanguageService, type Speech } from '../language/language.service';
import { LlmBlockedError, LlmProvider } from '../llm/llm-provider';
import type { ReadingSessionDocument } from '../sessions/reading-session.schema';
import { SessionsService } from '../sessions/sessions.service';
import type { Language } from '../users/user.schema';
import { UsersService } from '../users/users.service';
import { ChatMessage, type ChatMessageDocument } from './chat-message.schema';
import { answerPrompt, recapPrompt } from './prompts';
import { Recap, type RecapDocument } from './recap.schema';

const SHOWN_MESSAGES = 30;
/** Earlier questions sent along, so that "and who is she?" makes sense. */
const REMEMBERED_MESSAGES = 6;

/** Recaps, messages and notes from beyond the current page are spoilers during a re-read. */
@Injectable()
export class CompanionService {
  constructor(
    @InjectModel(Recap.name) private readonly recaps: Model<Recap>,
    @InjectModel(ChatMessage.name) private readonly messages: Model<ChatMessage>,
    private readonly books: BooksService,
    private readonly sessions: SessionsService,
    private readonly users: UsersService,
    private readonly llm: LlmProvider,
    private readonly languages: LanguageService,
  ) {}

  async get(
    userId: string,
    bookId: Types.ObjectId,
  ): Promise<{ recap: RecapDocument | null; messages: ChatMessageDocument[] }> {
    const [book, language] = await Promise.all([
      this.books.get(userId, bookId),
      this.languageOf(userId),
    ]);
    const [original, messages] = await Promise.all([
      this.latestOriginal(book),
      this.latestMessages(book, SHOWN_MESSAGES),
    ]);
    // Until it is translated, the English one is better than nothing.
    const translation = original && (await this.findTranslation(original, language));
    return { recap: translation ?? original, messages };
  }

  /** In the language of the user. Returns the saved recap when nothing was read since. */
  async recap(userId: string, bookId: Types.ObjectId): Promise<RecapDocument> {
    const [original, language] = await Promise.all([
      this.originalRecap(userId, bookId),
      this.languageOf(userId),
    ]);
    if (language === original.language) return original;

    const existing = await this.findTranslation(original, language);
    if (existing) return existing;
    const { sessionId, page } = original;
    const text = await unlessBlocked(this.languages.translate(original.text, language));
    return this.recaps.create({
      userId,
      bookId,
      sessionId,
      page,
      text,
      language,
      originalId: original._id,
    });
  }

  /** The recap read aloud. It is made once and then kept with the recap. */
  async audio(userId: string, recapId: Types.ObjectId): Promise<Speech> {
    const recap = await this.recaps.findOne({ _id: recapId, userId }).select('+audio').exec();
    if (!recap) throw new NotFoundException('Recap not found');
    if (recap.audio) return { audio: recap.audio, type: recap.audioType };
    if (!hasVoice(recap.language)) {
      throw new BadRequestException('There is no voice for this language yet');
    }

    const speech = await this.languages.speak(recap.text, recap.language);
    await recap.set({ audio: speech.audio, audioType: speech.type }).save();
    return speech;
  }

  /** The model writes in English only. Other languages are translations. */
  private async originalRecap(userId: string, bookId: Types.ObjectId): Promise<RecapDocument> {
    const book = await this.bookFor(userId, bookId);
    if (book.currentPage === 0) {
      throw new BadRequestException('Read a few pages first, then ask for a recap');
    }

    const [latest, sessions] = await Promise.all([
      this.latestOriginal(book),
      this.sessions.recentFor(book),
    ]);
    const sessionId = sessions[0]?._id ?? null;
    const isCurrent =
      latest && latest.createdAt > book.updatedAt && String(latest.sessionId) === String(sessionId);
    if (isCurrent) return latest;

    const text = await unlessBlocked(this.llm.generate(recapPrompt(contextOf(book, sessions))));
    return this.recaps.create({
      userId,
      bookId,
      sessionId,
      page: book.currentPage,
      text,
      language: 'en',
    });
  }

  async ask(
    userId: string,
    bookId: Types.ObjectId,
    question: string,
  ): Promise<ChatMessageDocument> {
    const book = await this.bookFor(userId, bookId);
    const [earlier, sessions] = await Promise.all([
      this.latestMessages(book, REMEMBERED_MESSAGES),
      this.sessions.recentFor(book),
    ]);

    const answer = await unlessBlocked(
      this.llm.generate(
        answerPrompt(
          contextOf(book, sessions),
          earlier.map((message) => ({ question: message.question, answer: message.answer })),
          question,
        ),
      ),
    );
    return this.messages.create({ userId, bookId, page: book.currentPage, question, answer });
  }

  private async bookFor(userId: string, bookId: Types.ObjectId): Promise<BookDocument> {
    const book = await this.books.get(userId, bookId);
    if (book.kind === 'newspaper') {
      throw new BadRequestException('The companion can only help with books');
    }
    return book;
  }

  private async languageOf(userId: string): Promise<Language> {
    const user = await this.users.findById(userId);
    if (!user) throw new UnauthorizedException();
    return user.preferredLanguage;
  }

  private findTranslation(
    { _id: originalId }: RecapDocument,
    language: Language,
  ): Promise<RecapDocument | null> {
    return this.recaps.findOne({ originalId, language }).exec();
  }

  private latestOriginal(book: BookDocument): Promise<RecapDocument | null> {
    return this.recaps
      .findOne({ ...upToCurrentPage(book), originalId: null })
      .sort({ createdAt: -1 })
      .exec();
  }

  /** Oldest first. */
  private async latestMessages(book: BookDocument, limit: number): Promise<ChatMessageDocument[]> {
    const newestFirst = await this.messages
      .find(upToCurrentPage(book))
      .sort({ createdAt: -1 })
      .limit(limit)
      .exec();
    return newestFirst.reverse();
  }
}

async function unlessBlocked(answer: Promise<string>): Promise<string> {
  try {
    return await answer;
  } catch (error) {
    if (!(error instanceof LlmBlockedError)) throw error;
    throw new UnprocessableEntityException('The companion can’t answer that. Try other words.');
  }
}

function upToCurrentPage({ userId, _id: bookId, currentPage }: BookDocument) {
  return { userId, bookId, page: { $lte: currentPage } };
}

function contextOf(book: BookDocument, newestFirst: ReadingSessionDocument[]) {
  const { title, author, currentPage, totalPages } = book;
  const notes = newestFirst
    .flatMap(({ endPage, notes }) =>
      endPage !== null && notes ? [{ page: endPage, text: notes }] : [],
    )
    .reverse();
  return { title, author, currentPage, totalPages, notes };
}
