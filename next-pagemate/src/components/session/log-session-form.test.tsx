import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { SavedSession } from '@/lib/saved-session';
import { mockApi, renderApp } from '@/test/render';
import { LogSessionForm } from './log-session-form';

const session = (kind: 'book' | 'newspaper', totalPages: number): SavedSession => ({
  id: 's1',
  startedAt: '',
  startPage: 0,
  book: { id: 'b1', kind, title: 'X', coverUrl: null, totalPages },
  targetMs: 600_000,
  activeMs: 90_000,
  resumedAt: null,
});

async function save(saved: SavedSession) {
  const requests = mockApi({ 'POST /sessions/s1/end': () => Response.json({}) });
  const onLogged = vi.fn();
  renderApp(
    <LogSessionForm session={saved} heading="Done" activeSeconds={90} onLogged={onLogged} />,
  );
  await userEvent.type(screen.getByLabelText('Note (optional)'), 'Elections');
  const page = screen.queryByLabelText('I’m on page');
  if (page) {
    await userEvent.clear(page);
    await userEvent.type(page, '12');
  }
  await userEvent.click(screen.getByRole('button', { name: 'Save session' }));
  await waitFor(() => expect(onLogged).toHaveBeenCalledOnce());
  return requests[0].body;
}

describe('LogSessionForm', () => {
  it('asks for the page of a book', async () => {
    expect(await save(session('book', 300))).toEqual({
      activeSeconds: 90,
      notes: 'Elections',
      endPage: 12,
    });
  });

  it('does not ask for a page of a newspaper', async () => {
    expect(await save(session('newspaper', 0))).toEqual({ activeSeconds: 90, notes: 'Elections' });
  });
});
