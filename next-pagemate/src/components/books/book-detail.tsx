'use client';

import { ChevronLeft } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { ReactNode } from 'react';
import { toast } from 'sonner';
import { ButtonLink } from '@/components/button-link';
import { ConfirmButton } from '@/components/confirm-button';
import { StartSessionButton } from '@/components/session/start-session-button';
import { Loading } from '@/components/loading';
import { Button } from '@/components/ui/button';
import { FieldError } from '@/components/ui/field';
import { ApiError } from '@/lib/api-client';
import { type Book, useBook, useDeleteBook, useUpdateBook } from '@/lib/books';
import { useUser } from '@/lib/user';
import { BookCover } from './book-cover';
import { BookProgress } from './book-progress';
import { EditBookDialog } from './edit-book-dialog';
import { ProgressForm } from './progress-form';

export function BookDetail({ id }: { id: string }) {
  const { data: book, error, refetch } = useBook(id);

  if (book) return <LoadedBook book={book} />;
  if (error instanceof ApiError && error.status < 500) {
    return (
      <div className="space-y-3">
        <h1 className="text-2xl font-semibold">Book not found</h1>
        <p className="text-muted-foreground">It may have been deleted.</p>
        <BackLink tab="reading">Go to your library</BackLink>
      </div>
    );
  }
  if (error) {
    return (
      <div role="alert" className="space-y-3">
        <p>We couldn’t load this book.</p>
        <Button variant="outline" onClick={() => refetch()}>
          Try again
        </Button>
      </div>
    );
  }
  return <Loading />;
}

function LoadedBook({ book }: { book: Book }) {
  const router = useRouter();
  const { data: user } = useUser();
  const update = useUpdateBook(book.id);
  const remove = useDeleteBook(book.id);
  const isNewspaper = book.kind === 'newspaper';
  const isBusy = update.isPending || remove.isPending;
  const error = update.error ?? remove.error;

  return (
    <div className="space-y-6">
      <BackLink tab={book.status}>Library</BackLink>

      <div className="flex gap-4">
        <BookCover url={book.coverUrl} kind={book.kind} className="w-24 self-start" />
        <div className="min-w-0 flex-1 space-y-1">
          <h1 className="text-xl font-semibold wrap-anywhere">{book.title}</h1>
          <p className="wrap-anywhere text-muted-foreground">
            {isNewspaper ? 'Newspaper' : book.author}
          </p>
        </div>
      </div>

      {!isNewspaper && <BookProgress book={book} />}

      {book.status === 'reading' && user && (
        <StartSessionButton book={book} user={user} className="h-12 w-full text-base" />
      )}

      {book.status === 'reading' && !isNewspaper && (
        // The key gives the form its new starting value after every change.
        <ProgressForm key={`${book.currentPage}/${book.totalPages}`} book={book} />
      )}

      <div className="flex flex-wrap gap-2">
        {book.status === 'wishlist' && (
          <Button disabled={isBusy} onClick={() => update.mutate({ status: 'reading' })}>
            Start reading
          </Button>
        )}
        {book.status === 'reading' && !isNewspaper && (
          <Button
            variant="outline"
            disabled={isBusy}
            onClick={() => update.mutate({ status: 'finished' })}
          >
            Mark as finished
          </Button>
        )}
        {book.status === 'finished' && (
          <ConfirmButton
            title="Read it again?"
            description="The book goes back to page 0 and no longer counts as finished."
            confirmLabel="Read again"
            disabled={isBusy}
            onConfirm={() => update.mutate({ status: 'reading' })}
          >
            Read again
          </ConfirmButton>
        )}
        {!isNewspaper && (
          <ButtonLink href={`/companion?book=${book.id}`} variant="outline">
            Ask a question
          </ButtonLink>
        )}
        <ButtonLink href={`/library/${book.id}/read`} variant="outline">
          Read here
        </ButtonLink>
        <EditBookDialog book={book} />
        <ConfirmButton
          variant="destructive"
          title={`Delete this ${book.kind}?`}
          description={
            isNewspaper
              ? `“${book.title}” leaves your library. Its reading days stay in your streak.`
              : `“${book.title}” and its progress will be gone for good.`
          }
          confirmLabel={`Delete ${book.kind}`}
          disabled={isBusy}
          onConfirm={() =>
            remove.mutate(undefined, {
              onSuccess: () => {
                toast.success(`“${book.title}” deleted`);
                router.replace(`/library?tab=${book.status}`);
              },
            })
          }
        >
          Delete
        </ConfirmButton>
      </div>

      {error && <FieldError>{error.message}</FieldError>}
    </div>
  );
}

function BackLink({ tab, children }: { tab: Book['status']; children: ReactNode }) {
  return (
    <Link
      href={`/library?tab=${tab}`}
      className="-ml-1 inline-flex h-9 items-center gap-1 rounded-md pr-2 text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <ChevronLeft aria-hidden className="size-4" />
      {children}
    </Link>
  );
}
