import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { EnvironmentVariables } from '../config/env.validation';
import { type BookSearchResultDto, MAX_PAGES } from './book.dto';

const TIMEOUT_MS = 8000;
const RESULT_LIMIT = 8;
const ISBN_LIMIT = 100;

type OpenLibraryDoc = {
  key: string;
  title: string;
  author_name?: string[];
  cover_i?: number;
  number_of_pages_median?: number;
  isbn?: string[];
};

/** Book search. API docs: https://openlibrary.org/dev/docs/api/search */
@Injectable()
export class OpenLibraryService {
  private readonly logger = new Logger(OpenLibraryService.name);
  private readonly userAgent: string;

  constructor(config: ConfigService<EnvironmentVariables, true>) {
    const contact = config.get('OPEN_LIBRARY_CONTACT', { infer: true });
    this.userAgent = contact ? `PageMate (${contact})` : 'PageMate';
  }

  async search(query: string): Promise<BookSearchResultDto[]> {
    const params = new URLSearchParams({
      q: query,
      limit: String(RESULT_LIMIT),
      fields: 'key,title,author_name,cover_i,number_of_pages_median',
    });

    return (await this.fetchDocs(params)).map(toSearchResult);
  }

  /** The ISBNs of the editions of a book. */
  async findIsbns(title: string, author: string): Promise<string[]> {
    const params = new URLSearchParams({ title, author, limit: '5', fields: 'title,isbn' });
    // Without workbooks and box sets, which have longer titles.
    const docs = (await this.fetchDocs(params)).filter(
      (doc) => mainTitle(doc.title) === mainTitle(title),
    );
    return [...new Set(docs.flatMap(({ isbn }) => isbn ?? []))].slice(0, ISBN_LIMIT);
  }

  private async fetchDocs(params: URLSearchParams): Promise<OpenLibraryDoc[]> {
    try {
      const response = await fetch(`https://openlibrary.org/search.json?${params}`, {
        headers: { 'User-Agent': this.userAgent },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (!response.ok) throw new Error(`Open Library answered ${response.status}`);

      return ((await response.json()) as { docs: OpenLibraryDoc[] }).docs;
    } catch (error) {
      this.logger.warn(`Book search failed: ${String(error)}`);
      throw new ServiceUnavailableException('Book search is not available right now');
    }
  }
}

/** Without the subtitle, which many editions leave out. */
const mainTitle = (title: string) => title.split(/[:(]/)[0].trim().toLowerCase();

function toSearchResult(doc: OpenLibraryDoc): BookSearchResultDto {
  const pages = doc.number_of_pages_median;
  return {
    key: doc.key,
    title: doc.title,
    author: doc.author_name?.join(', ') ?? null,
    coverUrl: doc.cover_i ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg` : null,
    totalPages: pages && pages <= MAX_PAGES ? pages : null,
  };
}
