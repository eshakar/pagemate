'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { type Book, useUpdateBook } from '@/lib/books';
import { BookForm } from './book-form';
import { NewspaperForm } from './newspaper-form';

export function EditBookDialog({ book }: { book: Book }) {
  const [open, setOpen] = useState(false);
  const update = useUpdateBook(book.id);

  const save = (changes: Parameters<typeof update.mutate>[0]) =>
    update.mutate(changes, {
      onSuccess: () => {
        setOpen(false);
        toast.success('Changes saved');
      },
    });

  function changeOpen(nextOpen: boolean) {
    if (nextOpen) update.reset();
    setOpen(nextOpen);
  }

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogTrigger render={<Button variant="outline">Edit</Button>} />
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit {book.kind}</DialogTitle>
        </DialogHeader>
        {book.kind === 'newspaper' ? (
          <NewspaperForm
            defaultTitle={book.title}
            submitLabel="Save changes"
            isPending={update.isPending}
            error={update.error}
            onSubmit={(title) => save({ title })}
          />
        ) : (
          <BookForm
            defaultValues={book}
            submitLabel="Save changes"
            isPending={update.isPending}
            error={update.error}
            onSubmit={({ title, author, totalPages }) => save({ title, author, totalPages })}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
