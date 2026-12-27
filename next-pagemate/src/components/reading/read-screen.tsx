'use client';

import { ChevronLeft } from 'lucide-react';
import Link from 'next/link';
import { Loading } from '@/components/loading';
import { useBook } from '@/lib/books';
import { useUser } from '@/lib/user';
import { Articles } from './articles';
import { BookReader } from './book-reader';
import { SessionTimer } from './session-timer';

/** Covers the whole window, so the page has as much room as possible. */
export function ReadScreen({ id }: { id: string }) {
  const { data: book, error } = useBook(id);
  const { data: user } = useUser();

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-background">
      <header className="flex h-14 shrink-0 items-center gap-2 border-b-2 pr-4 pl-2">
        <Link
          href={`/library/${id}`}
          aria-label="Back"
          className="flex size-10 shrink-0 items-center justify-center rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <ChevronLeft aria-hidden className="size-5" />
        </Link>
        <h1 className="min-w-0 flex-1 truncate font-medium">{book?.title}</h1>
        {book && user && <SessionTimer book={book} user={user} />}
      </header>
      {error ? (
        <p role="alert" className="p-4">
          {error.message}
        </p>
      ) : !book ? (
        <Loading />
      ) : book.kind === 'newspaper' ? (
        <Articles bookId={book.id} newspaper={book.title} />
      ) : (
        <BookReader book={book} />
      )}
    </div>
  );
}
