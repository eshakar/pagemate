'use client';

import { useRouter } from 'next/navigation';
import { type ComponentProps, useState } from 'react';
import { Button } from '@/components/ui/button';
import { FieldError } from '@/components/ui/field';
import type { Book } from '@/lib/books';
import { loadSession, saveSession } from '@/lib/saved-session';
import { useStartSession } from '@/lib/sessions';
import type { User } from '@/lib/user';

type StartSessionButtonProps = { book: Book; user: User; className?: string } & Pick<
  ComponentProps<typeof Button>,
  'variant'
>;

/** Starts a session, or goes back to the one that is still open. */
export function StartSessionButton({ book, user, variant, className }: StartSessionButtonProps) {
  const router = useRouter();
  const [openSession] = useState(() => loadSession(user.id));
  const start = useStartSession();

  function handleClick() {
    if (openSession) {
      router.push('/session');
      return;
    }
    start.mutate(book.id, {
      onSuccess: (session) => {
        saveSession(user.id, {
          id: session.id,
          startedAt: session.startedAt,
          startPage: session.startPage,
          book: {
            id: book.id,
            kind: book.kind,
            title: book.title,
            coverUrl: book.coverUrl,
            totalPages: book.totalPages,
          },
          targetMs: user.dailyGoalMinutes * 60_000,
          activeMs: 0,
          resumedAt: Date.now(),
        });
        router.push('/session');
      },
    });
  }

  return (
    <div className="space-y-2">
      <Button
        variant={variant}
        className={className}
        disabled={start.isPending}
        onClick={handleClick}
      >
        {openSession ? 'Continue session' : `Start ${user.dailyGoalMinutes}-min session`}
      </Button>
      {start.error && <FieldError>{start.error.message}</FieldError>}
    </div>
  );
}
