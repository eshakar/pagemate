import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import type { Book } from '@/lib/books';
import { mockApi, renderApp } from '@/test/render';
import { Articles } from './articles';
import { BookReader } from './book-reader';

const article = {
  title: 'Rain',
  url: 'https://www.paper.test/rain',
  author: 'Mina',
  summary: 'Heavy rain',
  publishedAt: null,
  paragraphs: [],
};

const showNews = (response: () => Response, newspaper = 'Village News') => {
  mockApi({ 'GET /books/n1/articles': response });
  renderApp(<Articles bookId="n1" newspaper={newspaper} />);
};

describe('Articles', () => {
  it('shows the summary and links to the paper', async () => {
    showNews(() => Response.json({ language: 'en', licence: null, articles: [article] }));
    await screen.findByText('Heavy rain');
    const link = screen.getByRole<HTMLAnchorElement>('link', { name: 'Read on paper.test' });
    expect(link.href).toBe(article.url);
    expect(screen.queryByText('Read the article')).toBeNull();
  });

  it('shows the whole article with its author when the licence allows it', async () => {
    const articles = [{ ...article, paragraphs: ['One.', 'Two.'] }];
    showNews(() => Response.json({ language: 'en', licence: 'CC BY 3.0', articles }));
    await screen.findByText('Two.');
    screen.getByText('By Mina. Shown as plain text under CC BY 3.0.');
  });

  it('links to the site of a known paper without a feed', async () => {
    const missing = () => Response.json({ message: 'Not here' }, { status: 404 });
    showNews(missing, 'anandabazar patrika');
    const link = await screen.findByRole<HTMLAnchorElement>('link', { name: 'Open the e-paper' });
    expect(link.href).toBe('https://epaper.anandabazar.com/');
    expect(link.target).toBe('_blank');
  });

  it('explains it when a paper has no feed', async () => {
    showNews(() => Response.json({ message: 'Village News can’t be read here' }, { status: 404 }));
    await screen.findByText('Village News can’t be read here');
  });
});

describe('BookReader', () => {
  const book = { id: 'b1', title: 'Gora', author: 'Tagore' } as Book;
  const edition = { author: null, year: 1900, isPreview: false };
  beforeEach(() => window.localStorage.clear());

  it('opens the first edition, and remembers another choice', async () => {
    const editions = [
      {
        ...edition,
        id: 'english',
        url: 'https://archive.org/embed/english',
        title: 'Gora',
        language: 'eng',
      },
      {
        ...edition,
        id: 'bengali',
        url: 'https://archive.org/embed/bengali',
        title: 'Gora',
        language: 'ben',
      },
    ];
    mockApi({ 'GET /books/b1/editions': () => Response.json(editions) });
    const { unmount } = renderApp(<BookReader book={book} />);
    const frame = () => document.querySelector('iframe')?.src;

    const select = await screen.findByLabelText('Edition');
    expect(frame()).toBe('https://archive.org/embed/english');
    await userEvent.selectOptions(select, 'bengali');
    expect(frame()).toBe('https://archive.org/embed/bengali');

    unmount();
    renderApp(<BookReader book={book} />);
    await screen.findByLabelText('Edition');
    expect(frame()).toBe('https://archive.org/embed/bengali');
  });

  it('says that a preview is not the whole book', async () => {
    const preview = { ...edition, id: 'g1', url: 'https://books.google.com/x', isPreview: true };
    const editions = [{ ...preview, title: 'Atomic Habits', language: null, year: null }];
    mockApi({ 'GET /books/b1/editions': () => Response.json(editions) });
    renderApp(<BookReader book={book} />);
    await screen.findByText(/shows only some of the pages/);
    screen.getByRole('option', { name: 'Preview 1 · Atomic Habits' });
  });

  it('explains it when there is no free edition', async () => {
    mockApi({ 'GET /books/b1/editions': () => Response.json([]) });
    renderApp(<BookReader book={book} />);
    await screen.findByText('Not available to read here');
  });
});
