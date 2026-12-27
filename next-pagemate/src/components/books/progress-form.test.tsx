import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Book } from '@/lib/books';
import { StreakBadge } from '@/components/streak-badge';
import { mockApi, renderApp } from '@/test/render';
import { BookDetail } from './book-detail';
import { ProgressForm } from './progress-form';

vi.mock('next/navigation', () => ({ useRouter: () => ({}) }));

const book = {
  id: 'b1',
  kind: 'book',
  title: 'Emma',
  totalPages: 474,
  currentPage: 10,
  status: 'reading',
} as Book;

async function savePage(page: string) {
  const input = screen.getByLabelText('I’m on page');
  await userEvent.clear(input);
  await userEvent.type(input, page);
  await userEvent.click(screen.getByRole('button', { name: 'Save page' }));
  return input;
}

describe('ProgressForm', () => {
  it('does not send a page that the book does not have', async () => {
    const requests = mockApi({});
    renderApp(<ProgressForm book={book} />);
    const input = await savePage('475');

    const note = await screen.findByText(/474/);
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.getAttribute('aria-describedby')).toBe(note.id);
    expect(requests).toHaveLength(0);
  });

  it('confirms a saved page, although the book page then replaces the form', async () => {
    const requests = mockApi({
      'GET /books/b1': () => Response.json(book),
      // The badge is refreshed after saving, and the form is gone before that is done.
      'GET /dashboard': async () => {
        await new Promise((resolve) => setTimeout(resolve, 50));
        return Response.json({ streak: { currentStreak: 6 } });
      },
      'PATCH /books/b1/progress': () => Response.json({ ...book, currentPage: 42 }),
    });
    renderApp(
      <>
        <StreakBadge />
        <BookDetail id="b1" />
      </>,
    );
    await screen.findByLabelText('I’m on page');
    await savePage('42');

    await screen.findByText('Page saved');
    await screen.findByText(/Page 42 of 474/);
    expect(requests.find(({ route }) => route.startsWith('PATCH'))?.body).toEqual({
      currentPage: 42,
    });
  });
});
