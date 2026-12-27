'use client';

import { ExternalLink } from 'lucide-react';
import { useState } from 'react';
import { Loading } from '@/components/loading';
import { Button, buttonVariants } from '@/components/ui/button';
import type { Book } from '@/lib/books';
import { type Edition, useEditions } from '@/lib/reading';

const LANGUAGE_NAMES = new Intl.DisplayNames('en', { type: 'language' });

const choiceKey = (bookId: string) => `pagemate:edition:${bookId}`;

export function BookReader({ book }: { book: Book }) {
  const { data: editions, error, refetch } = useEditions(book.id);
  const [chosenId, setChosenId] = useState(() => window.localStorage.getItem(choiceKey(book.id)));

  if (error) {
    return (
      <div role="alert" className="space-y-3 p-4">
        <p>{error.message}</p>
        <Button variant="outline" onClick={() => refetch()}>
          Try again
        </Button>
      </div>
    );
  }
  if (!editions) return <Loading />;

  const edition = editions.find(({ id }) => id === chosenId) ?? editions.at(0);
  if (!edition) {
    return (
      <div className="space-y-2 p-4">
        <p className="font-medium">Not available to read here</p>
        <p className="text-muted-foreground">
          It is still in copyright, and its publisher offers no preview. Read your own copy and use
          the timer, or look for one to borrow.
        </p>
        <a
          href={`https://openlibrary.org/search?${new URLSearchParams({ q: `${book.title} ${book.author}` })}`}
          target="_blank"
          rel="noreferrer"
          className={buttonVariants({ variant: 'outline' })}
        >
          Look on Open Library <ExternalLink aria-hidden />
        </a>
      </div>
    );
  }

  return (
    <>
      <div className="flex shrink-0 items-center gap-2 border-b px-4 py-2 text-sm">
        <label htmlFor="edition">Edition</label>
        <select
          id="edition"
          value={edition.id}
          onChange={(event) => {
            window.localStorage.setItem(choiceKey(book.id), event.target.value);
            setChosenId(event.target.value);
          }}
          className="h-9 min-w-0 flex-1 rounded-lg border-2 border-input bg-background px-2 outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {editions.map((item, index) => (
            <option key={item.id} value={item.id}>
              {describe(item, index)}
            </option>
          ))}
        </select>
      </div>
      {edition.isPreview && (
        <p className="shrink-0 border-b px-4 py-2 text-sm text-muted-foreground">
          This book is still in copyright, so its publisher shows only some of the pages.
        </p>
      )}
      <div className="relative flex-1">
        {/* Behind the frame, which is see-through until the book appears. */}
        <p className="absolute inset-x-0 top-1/3 px-4 text-center text-muted-foreground">
          Opening the book. This can take half a minute.
        </p>
        <iframe
          key={edition.id}
          src={edition.url}
          title={edition.title}
          // It cannot move this window to another address.
          sandbox="allow-scripts allow-same-origin allow-popups allow-forms"
          allow="fullscreen"
          className="relative size-full"
        />
      </div>
    </>
  );
}

function describe({ title, language, year, isPreview }: Edition, index: number): string {
  return [isPreview && `Preview ${index + 1}`, language && languageName(language), year, title]
    .filter(Boolean)
    .join(' · ');
}

/** The Archive has both codes, such as "ben", and names. */
function languageName(language: string): string {
  return /^[a-z]{2,3}$/.test(language) ? (LANGUAGE_NAMES.of(language) ?? language) : language;
}
