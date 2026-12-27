'use client';

import { useEffect, useState } from 'react';
import { Field, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { type BookSearchResult, MIN_SEARCH_LENGTH, useBookSearch } from '@/lib/books';
import { BookCover } from './book-cover';

/** Waits until typing pauses, so not every keystroke becomes a request. */
function useDebounced(value: string, delayMs: number): string {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);
  return debounced;
}

export function BookSearch({ onSelect }: { onSelect: (result: BookSearchResult) => void }) {
  const [text, setText] = useState('');
  const query = useDebounced(text.trim(), 400);
  const { data: results, isFetching, isError } = useBookSearch(query);

  return (
    <div className="space-y-3">
      <Field>
        <FieldLabel htmlFor="book-search">Search by title or author</FieldLabel>
        <Input
          id="book-search"
          type="search"
          autoComplete="off"
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
      </Field>

      <p role="status" className="text-muted-foreground empty:hidden">
        {statusText()}
      </p>

      {results && results.length > 0 && (
        <ul className="-mx-2 max-h-72 overflow-y-auto">
          {results.map((result) => (
            <li key={result.key}>
              <button
                type="button"
                onClick={() => onSelect(result)}
                className="flex w-full items-center gap-3 rounded-lg p-2 text-left outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset"
              >
                <BookCover url={result.coverUrl} className="w-9" />
                <span className="min-w-0">
                  <span className="line-clamp-2 font-medium">{result.title}</span>
                  <span className="line-clamp-1 text-muted-foreground">
                    {[
                      result.totalPages && `${result.totalPages} pages`,
                      result.author ?? 'Unknown author',
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );

  function statusText(): string {
    if (query.length < MIN_SEARCH_LENGTH) return 'Type at least 3 letters.';
    if (isFetching) return 'Searching Open Library…';
    if (isError) return 'Search isn’t working right now. You can enter the book by hand.';
    if (results?.length === 0) {
      return 'No matches. Check the spelling, try the title in English letters, or enter the book by hand.';
    }
    return 'Tap your book to add it.';
  }
}
