'use client';

import { useSearchParams } from 'next/navigation';
import { ButtonLink } from '@/components/button-link';
import { Loading } from '@/components/loading';
import { Button } from '@/components/ui/button';
import { ApiError } from '@/lib/api-client';
import { useBook } from '@/lib/books';
import { useCompanion } from '@/lib/companion';
import { useDashboard } from '@/lib/dashboard';
import { Chat } from './chat';

/** Talks about the book in `?book=`, or else about today's book. */
export function Companion() {
  const requestedId = useSearchParams().get('book');
  const dashboard = useDashboard();
  const bookId = requestedId ?? dashboard.data?.todaysBook?.id;

  if (bookId) return <BookCompanion key={bookId} bookId={bookId} />;
  if (dashboard.data) {
    return <NoBook>Add a book to your library, then ask anything about it.</NoBook>;
  }
  if (dashboard.isError) return <LoadError onRetry={() => dashboard.refetch()} />;
  return <Loading />;
}

function BookCompanion({ bookId }: { bookId: string }) {
  const book = useBook(bookId);
  const companion = useCompanion(bookId);
  const error = book.error ?? companion.error;

  if (book.data && companion.data) {
    return <Chat book={book.data} messages={companion.data.messages} />;
  }
  if (error instanceof ApiError && error.status < 500) {
    return <NoBook>We couldn’t find this book. It may have been deleted.</NoBook>;
  }
  if (error) {
    return (
      <LoadError
        onRetry={() => {
          void book.refetch();
          void companion.refetch();
        }}
      />
    );
  }
  return <Loading />;
}

function NoBook({ children }: { children: string }) {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Companion</h1>
      <p className="text-muted-foreground">{children}</p>
      <ButtonLink href="/library">Go to your library</ButtonLink>
    </div>
  );
}

function LoadError({ onRetry }: { onRetry: () => void }) {
  return (
    <div role="alert" className="space-y-3">
      <p>We couldn’t load your companion.</p>
      <Button variant="outline" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}
