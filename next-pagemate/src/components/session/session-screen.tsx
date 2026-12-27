'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ButtonLink } from '@/components/button-link';
import { BookCover } from '@/components/books/book-cover';
import { ConfirmButton } from '@/components/confirm-button';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import {
  elapsedMs,
  loadSession,
  pause,
  resume,
  type SavedSession,
  saveSession,
} from '@/lib/saved-session';
import type { EndedSession } from '@/lib/sessions';
import { formatTime, useNow } from '@/lib/timer';
import { useUser } from '@/lib/user';
import { LogSessionForm } from './log-session-form';
import { SessionResult } from './session-result';

export function SessionScreen() {
  const { data: user } = useUser();
  return user ? <Session userId={user.id} /> : null;
}

/** Timer first, then the form for the end page, then the result. */
function Session({ userId }: { userId: string }) {
  const router = useRouter();
  const [session, setSession] = useState(() => loadSession(userId));
  const [isLogging, setIsLogging] = useState(false);
  const [result, setResult] = useState<EndedSession | null>(null);
  const now = useNow(session !== null && session.resumedAt !== null);

  function change(next: SavedSession | null) {
    saveSession(userId, next);
    setSession(next);
  }

  if (result) return <SessionResult result={result} />;
  if (!session) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold">No session running</h1>
        <ButtonLink href="/">Go to home</ButtonLink>
      </div>
    );
  }

  const elapsed = elapsedMs(session, now);
  const isTimeUp = elapsed >= session.targetMs;
  const isPaused = session.resumedAt === null;

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-3">
        <BookCover url={session.book.coverUrl} kind={session.book.kind} className="w-12" />
        <div className="min-w-0">
          <p className="line-clamp-2 font-medium wrap-anywhere">{session.book.title}</p>
          <p className="text-sm text-muted-foreground tabular-nums">
            {session.book.kind === 'newspaper' ? 'Newspaper' : `From page ${session.startPage}`}
          </p>
        </div>
      </div>

      {isLogging || isTimeUp ? (
        <>
          <LogSessionForm
            session={session}
            heading={`${isTimeUp ? 'Time’s up. ' : ''}${session.book.kind === 'newspaper' ? 'What did you read?' : 'Where did you stop?'}`}
            activeSeconds={Math.floor(elapsed / 1000)}
            onLogged={(ended) => {
              change(null);
              setResult(ended);
            }}
          />
          {!isTimeUp && (
            <Button variant="ghost" className="w-full" onClick={() => setIsLogging(false)}>
              Back to the timer
            </Button>
          )}
        </>
      ) : (
        <div className="space-y-6 text-center">
          <h1 className="text-muted-foreground">{isPaused ? 'Paused' : 'Time to read'}</h1>
          <p role="timer" className="text-7xl font-semibold tabular-nums">
            {formatTime(session.targetMs - elapsed)}
          </p>
          <Progress value={(elapsed / session.targetMs) * 100} aria-label="Session progress" />
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="outline"
              className="h-12 text-base"
              onClick={() =>
                change(isPaused ? resume(session, Date.now()) : pause(session, Date.now()))
              }
            >
              {isPaused ? 'Resume' : 'Pause'}
            </Button>
            <Button
              className="h-12 text-base"
              onClick={() => {
                change(pause(session, Date.now()));
                setIsLogging(true);
              }}
            >
              Finish
            </Button>
          </div>
          <ButtonLink href={`/library/${session.book.id}/read`} variant="ghost">
            Read here
          </ButtonLink>
        </div>
      )}

      <ConfirmButton
        variant="ghost"
        className="w-full text-muted-foreground"
        title="Discard this session?"
        description="Its reading time won’t be saved or count towards your streak."
        confirmLabel="Discard session"
        onConfirm={() => {
          saveSession(userId, null);
          router.replace('/');
        }}
      >
        Discard session
      </ConfirmButton>
    </div>
  );
}
