import type { Book } from './books';

const DAY_MS = 24 * 60 * 60 * 1000;

/** The running session, kept in the browser so a reload or closed tab does not lose it. */
export type SavedSession = {
  id: string;
  startedAt: string;
  startPage: number;
  book: Pick<Book, 'id' | 'kind' | 'title' | 'coverUrl' | 'totalPages'>;
  targetMs: number;
  /** Reading time up to the last pause. */
  activeMs: number;
  /** When the timer was last started, or null while paused. */
  resumedAt: number | null;
};

/** Counted from the clock, not from ticks, so it stays right while the phone sleeps. */
export function elapsedMs(session: SavedSession, now: number): number {
  const running = session.resumedAt === null ? 0 : Math.max(0, now - session.resumedAt);
  return Math.min(session.targetMs, session.activeMs + running);
}

export const pause = (session: SavedSession, now: number): SavedSession => ({
  ...session,
  activeMs: elapsedMs(session, now),
  resumedAt: null,
});

export const resume = (session: SavedSession, now: number): SavedSession => ({
  ...session,
  resumedAt: now,
});

const storageKey = (userId: string) => `pagemate:session:${userId}`;

export function loadSession(userId: string): SavedSession | null {
  const json = window.localStorage.getItem(storageKey(userId));
  if (!json) return null;
  const session = JSON.parse(json) as SavedSession;
  // The API has deleted unfinished sessions of this age.
  return Date.now() - Date.parse(session.startedAt) < DAY_MS ? session : null;
}

export function saveSession(userId: string, session: SavedSession | null): void {
  if (session) window.localStorage.setItem(storageKey(userId), JSON.stringify(session));
  else window.localStorage.removeItem(storageKey(userId));
}
