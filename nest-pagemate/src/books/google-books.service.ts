import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { fetchWithRetry } from '../common/fetch-with-retry';
import { OpenLibraryService } from './open-library.service';
import type { EditionDto } from './reading.dto';

const TIMEOUT_MS = 8000;
const RESULT_LIMIT = 5;

/** ISBNs for English-speaking countries. Google does not tell the language itself. */
const ENGLISH_ISBN = /^ISBN:(978[01]|9798|[01]\d{8}[\dX]$)/;

type Viewability = { preview: string; embeddable?: boolean; preview_url: string };

/**
 * Pages of newer books that their publishers let Google show. No key is needed.
 * API docs: https://developers.google.com/books/docs/dynamic-links
 * shortcut: Google answers for the country of this server, ask from the browser when readers
 * and server are in different countries.
 */
@Injectable()
export class GoogleBooksService {
  private readonly logger = new Logger(GoogleBooksService.name);

  constructor(private readonly openLibrary: OpenLibraryService) {}

  async findPreviews(title: string, author: string): Promise<EditionDto[]> {
    const isbns = await this.openLibrary.findIsbns(title, author);
    if (isbns.length === 0) return [];

    try {
      const params = new URLSearchParams({
        jscmd: 'viewapi',
        callback: 'x',
        bibkeys: isbns.map((isbn) => `ISBN:${isbn}`).join(','),
      });
      const response = await fetchWithRetry(
        `https://books.google.com/books?${params}`,
        { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; PageMate)' } },
        TIMEOUT_MS,
      );
      if (!response.ok) throw new Error(`Google Books answered ${response.status}`);

      // The answer is a call, "x({…});", with one entry for each ISBN that Google knows.
      const script = await response.text();
      const json = script.slice(script.indexOf('{'), script.lastIndexOf('}') + 1);
      const books = JSON.parse(json || '{}') as Record<string, Viewability>;
      const isEnglishById = new Map<string, boolean>();
      for (const [key, { preview, embeddable, preview_url }] of Object.entries(books)) {
        const id = new URL(preview_url).searchParams.get('id');
        if (id && embeddable && preview !== 'noview') isEnglishById.set(id, ENGLISH_ISBN.test(key));
      }

      const previews = [...isEnglishById].sort(([, a], [, b]) => Number(b) - Number(a));
      return previews.slice(0, RESULT_LIMIT).map(([id, isEnglish]) => ({
        id,
        url: `https://books.google.com/books?${new URLSearchParams({ id, printsec: 'frontcover', output: 'embed' })}`,
        isPreview: true,
        title,
        author,
        language: isEnglish ? 'eng' : null,
        year: null,
      }));
    } catch (error) {
      this.logger.warn(`Looking for a preview failed: ${String(error)}`);
      throw new ServiceUnavailableException('Google Books is not available right now');
    }
  }
}
