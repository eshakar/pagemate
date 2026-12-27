'use client';

import { useState } from 'react';
import { ButtonLink } from '@/components/button-link';
import { StartSessionButton } from '@/components/session/start-session-button';
import type { Book } from '@/lib/books';
import { elapsedMs, loadSession } from '@/lib/saved-session';
import { formatTime, useNow } from '@/lib/timer';
import type { User } from '@/lib/user';

/** Leaves room for the title next to it. */
const SMALL = 'h-9 px-3 text-xs tabular-nums';

/** The time left in the session for this book. The timer screen does the rest. */
export function SessionTimer({ book, user }: { book: Book; user: User }) {
  const [session] = useState(() => loadSession(user.id));
  const now = useNow(session !== null && session.resumedAt !== null);

  if (!session) {
    return book.status === 'finished' ? null : (
      <StartSessionButton book={book} user={user} variant="outline" className={SMALL} />
    );
  }
  if (session.book.id !== book.id) return null;

  const left = session.targetMs - elapsedMs(session, now);
  return (
    <ButtonLink href="/session" variant={left > 0 ? 'outline' : 'default'} className={SMALL}>
      {left <= 0
        ? 'Time’s up · Save'
        : `${formatTime(left)} · ${session.resumedAt === null ? 'Paused' : 'Finish'}`}
    </ButtonLink>
  );
}
