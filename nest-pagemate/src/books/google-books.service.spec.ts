import { Logger } from '@nestjs/common';
import { GoogleBooksService } from './google-books.service';
import type { OpenLibraryService } from './open-library.service';

describe('GoogleBooksService', () => {
  const fetchMock = jest.spyOn(globalThis, 'fetch');
  const service = (isbns: string[]) =>
    new GoogleBooksService({
      findIsbns: () => Promise.resolve(isbns),
    } as unknown as OpenLibraryService);

  beforeEach(() => {
    fetchMock.mockReset();
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
  });
  afterAll(() => jest.restoreAllMocks());

  it('gives each preview once, English first, and only those that may be embedded', async () => {
    const entry = (id: string, preview: string, embeddable: boolean) => ({
      preview,
      embeddable,
      preview_url: `https://books.google.com/books?id=${id}&source=gbs_ViewAPI`,
    });
    const books = {
      'ISBN:9789390085255': entry('hindi', 'partial', true),
      'ISBN:9781473537804': entry('one', 'partial', true),
      'ISBN:1473537800': entry('one', 'partial', true),
      c: entry('two', 'noview', false),
      d: entry('three', 'partial', false),
    };
    fetchMock.mockResolvedValueOnce(new Response(`x(${JSON.stringify(books)});`));
    expect(await service(['1', '2']).findPreviews('Atomic Habits', 'James Clear')).toMatchObject([
      {
        id: 'one',
        isPreview: true,
        language: 'eng',
        url: 'https://books.google.com/books?id=one&printsec=frontcover&output=embed',
      },
      { id: 'hindi', language: null },
    ]);
  });

  it('does not ask Google about a book without an ISBN', async () => {
    expect(await service([]).findPreviews('My diary', 'Me')).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('is unavailable when Google fails', async () => {
    fetchMock.mockResolvedValueOnce(new Response('<html>', { status: 403 }));
    await expect(service(['1']).findPreviews('A', 'B')).rejects.toThrow('not available');
  });
});
