import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { fetchWithRetry } from '../common/fetch-with-retry';
import type { EditionDto } from './reading.dto';

const TIMEOUT_MS = 12_000;
const RESULT_LIMIT = 10;

/**
 * Books scanned by libraries. Uploads by the public are left out, because many of them are
 * copies of books that are still in copyright.
 */
const COLLECTIONS = [
  'americana',
  'cdl',
  'digitallibraryindia',
  'europeanlibraries',
  'gutenberg',
  'toronto',
];

type ArchiveDoc = {
  identifier: string;
  title: string | string[];
  creator?: string | string[];
  language?: string | string[];
  year?: number | string;
};

/** Free scans of old books. API docs: https://archive.org/developers/ */
@Injectable()
export class ArchiveService {
  private readonly logger = new Logger(ArchiveService.name);

  /** The most popular first. Empty for books that are not free to read. */
  async findEditions(title: string, author: string): Promise<EditionDto[]> {
    // Without the subtitle, which differs between editions.
    const titleWords = wordsOf(title.split(/[:(]/)[0]);
    const authorWords = wordsOf(author).filter((word) => word.length > 2);
    if (titleWords.length === 0 || authorWords.length === 0) return [];

    const params = new URLSearchParams({
      q: [
        `title:("${titleWords.join(' ')}")`,
        // Any part of the name, because its spelling and order differ between libraries.
        `creator:(${authorWords.map(orSimilar).join(' OR ')})`,
        `collection:(${COLLECTIONS.join(' OR ')})`,
        'mediatype:texts',
        '-access-restricted-item:true',
      ].join(' AND '),
      'sort[]': 'downloads desc',
      rows: String(RESULT_LIMIT),
      output: 'json',
    });
    for (const field of ['identifier', 'title', 'creator', 'language', 'year']) {
      params.append('fl[]', field);
    }

    try {
      const response = await fetchWithRetry(
        `https://archive.org/advancedsearch.php?${params}`,
        { headers: { 'User-Agent': 'PageMate' } },
        TIMEOUT_MS,
      );
      if (!response.ok) throw new Error(`Internet Archive answered ${response.status}`);
      const body = (await response.json()) as { response: { docs: ArchiveDoc[] } };
      return body.response.docs.map((doc) => ({
        id: doc.identifier,
        url: `https://archive.org/embed/${encodeURIComponent(doc.identifier)}`,
        isPreview: false,
        title: first(doc.title) ?? doc.identifier,
        author: first(doc.creator) ?? null,
        language: first(doc.language) ?? null,
        year: Number(doc.year) || null,
      }));
    } catch (error) {
      this.logger.warn(`Looking for a free edition failed: ${String(error)}`);
      throw new ServiceUnavailableException('The Internet Archive is not available right now');
    }
  }
}

/** Only letters, digits and apostrophes, so nothing in a title can change the query. */
const wordsOf = (text: string): string[] =>
  text.replaceAll('’', "'").match(/[\p{L}\p{M}\p{N}']+/gu) ?? [];

/** Up to two other letters in long names: "Bandyopādhyāẏa" is also "Bandyopadhyay". */
const orSimilar = (name: string) => {
  // Splits off the accents of Latin letters and drops them. Indian vowel signs stay.
  const plain = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .normalize('NFC');
  return plain.length > 7 ? `${plain}~2` : `"${plain}"`;
};

const first = <T>(value: T | T[] | undefined) => (Array.isArray(value) ? value[0] : value);
