'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Loading } from '@/components/loading';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { type Book, BOOK_STATUSES, type BookStatus, useBooks } from '@/lib/books';
import { AddBookDialog } from './add-book-dialog';
import { BookCover } from './book-cover';
import { BookProgress } from './book-progress';

const TABS: Record<BookStatus, { label: string; empty: string }> = {
  reading: {
    label: 'Reading',
    empty: 'Nothing on the go. Add the book or newspaper you’re reading now.',
  },
  finished: { label: 'Finished', empty: 'Books you finish will show up here.' },
  wishlist: { label: 'Wishlist', empty: 'Save books here that you want to read later.' },
};

const isStatus = (value: string | null): value is BookStatus =>
  BOOK_STATUSES.some((status) => status === value);

/** The open tab lives in the URL, so coming back from a book returns to the same tab. */
export function Library() {
  const params = useSearchParams();
  const tab = params.get('tab');
  const status = isStatus(tab) ? tab : 'reading';

  const openTab = (next: BookStatus) => window.history.replaceState(null, '', `?tab=${next}`);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Library</h1>
        <AddBookDialog startOpen={params.has('add')} defaultStatus={status} onAdded={openTab} />
      </div>
      <Tabs value={status} onValueChange={openTab}>
        <TabsList className="w-full group-data-horizontal/tabs:h-11">
          {BOOK_STATUSES.map((value) => (
            <TabsTrigger key={value} value={value}>
              {TABS[value].label}
            </TabsTrigger>
          ))}
        </TabsList>
        {BOOK_STATUSES.map((value) => (
          <TabsContent key={value} value={value} className="pt-4">
            <BookList status={value} />
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}

function BookList({ status }: { status: BookStatus }) {
  const { data: books, isError, refetch } = useBooks(status);

  if (books?.length === 0) {
    return <p className="py-12 text-center text-muted-foreground">{TABS[status].empty}</p>;
  }
  if (books) {
    return (
      <ul className="divide-y">
        {books.map((book) => (
          <BookRow key={book.id} book={book} />
        ))}
      </ul>
    );
  }
  if (isError) {
    return (
      <div role="alert" className="space-y-3">
        <p>We couldn’t load your books.</p>
        <Button variant="outline" onClick={() => refetch()}>
          Try again
        </Button>
      </div>
    );
  }
  return <Loading />;
}

function BookRow({ book }: { book: Book }) {
  return (
    <li>
      <Link
        href={`/library/${book.id}`}
        className="flex items-center gap-4 rounded-lg py-3 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <BookCover url={book.coverUrl} kind={book.kind} className="w-14" />
        <div className="min-w-0 flex-1 space-y-1">
          <p className="line-clamp-2 text-base font-medium wrap-anywhere">{book.title}</p>
          <p className="line-clamp-1 text-muted-foreground">
            {book.kind === 'newspaper' ? 'Newspaper' : book.author}
          </p>
          {book.kind === 'book' && book.status === 'reading' && <BookProgress book={book} />}
          {book.status !== 'reading' && (
            <p className="text-muted-foreground tabular-nums">
              {book.finishedAt
                ? `Finished ${formatDate(book.finishedAt)}`
                : `${book.totalPages} pages`}
            </p>
          )}
        </div>
      </Link>
    </li>
  );
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-IN', { dateStyle: 'medium' });
}
