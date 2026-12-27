'use client';

import { Plus } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { type BookSearchResult, type BookStatus, useAddBook, useAddNewspaper } from '@/lib/books';
import { BookForm } from './book-form';
import { BookSearch } from './book-search';
import { NewspaperForm } from './newspaper-form';

type Draft = Pick<BookSearchResult, 'title' | 'author' | 'coverUrl' | 'totalPages'>;

const EMPTY_DRAFT: Draft = { title: '', author: '', coverUrl: null, totalPages: null };

type AddBookDialogProps = {
  startOpen: boolean;
  defaultStatus: BookStatus;
  onAdded: (status: BookStatus) => void;
};

/** Two steps: find the book (or skip that), then check its details. */
export function AddBookDialog({ startOpen, defaultStatus, onAdded }: AddBookDialogProps) {
  const [open, setOpen] = useState(startOpen);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [isNewspaper, setIsNewspaper] = useState(false);
  const addBook = useAddBook();
  const addNewspaper = useAddNewspaper();

  function finish(title: string, status: BookStatus) {
    setOpen(false);
    toast.success(`“${title}” added`);
    onAdded(status);
  }

  function changeOpen(nextOpen: boolean) {
    if (nextOpen) {
      setDraft(null);
      setIsNewspaper(false);
      addBook.reset();
      addNewspaper.reset();
    }
    setOpen(nextOpen);
  }

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogTrigger
        render={
          <Button>
            <Plus aria-hidden /> Add a book
          </Button>
        }
      />
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isNewspaper ? 'Add a newspaper' : draft ? 'Check the details' : 'Add a book'}
          </DialogTitle>
          <DialogDescription>
            {isNewspaper
              ? 'Its sessions count towards your streak, not your book goal.'
              : draft
                ? draft.title && !draft.totalPages
                  ? 'Almost done. We only need the number of pages.'
                  : 'Correct anything that differs from your copy.'
                : 'Search for it, then tap it in the list.'}
          </DialogDescription>
        </DialogHeader>

        {isNewspaper ? (
          <>
            <NewspaperForm
              submitLabel="Add newspaper"
              isPending={addNewspaper.isPending}
              error={addNewspaper.error}
              onSubmit={(title) =>
                addNewspaper.mutate(title, { onSuccess: () => finish(title, 'reading') })
              }
            />
            <Button variant="ghost" onClick={() => setIsNewspaper(false)}>
              Back to books
            </Button>
          </>
        ) : draft ? (
          <>
            <BookForm
              withStatus
              defaultValues={{
                title: draft.title,
                author: draft.author ?? '',
                totalPages: draft.totalPages ?? undefined,
                status: defaultStatus,
              }}
              submitLabel="Add book"
              isPending={addBook.isPending}
              error={addBook.error}
              onSubmit={(values) =>
                addBook.mutate(
                  { ...values, coverUrl: draft.coverUrl ?? undefined },
                  { onSuccess: () => finish(values.title, values.status) },
                )
              }
            />
            <Button variant="ghost" onClick={() => setDraft(null)}>
              Back to search
            </Button>
          </>
        ) : (
          <>
            <BookSearch onSelect={setDraft} />
            <Button variant="outline" onClick={() => setDraft(EMPTY_DRAFT)}>
              Enter by hand
            </Button>
            <Button variant="outline" onClick={() => setIsNewspaper(true)}>
              Add a newspaper instead
            </Button>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
