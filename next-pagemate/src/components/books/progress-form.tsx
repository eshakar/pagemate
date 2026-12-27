'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { FormField } from '@/components/form-field';
import { Button } from '@/components/ui/button';
import { FieldError } from '@/components/ui/field';
import { type Book, useUpdateProgress } from '@/lib/books';
import { wholeNumber } from '@/lib/form-rules';

export function ProgressForm({ book }: { book: Book }) {
  const updateProgress = useUpdateProgress(book.id);
  const { register, handleSubmit, formState } = useForm({
    resolver: zodResolver(z.object({ currentPage: wholeNumber(0, book.totalPages) })),
    defaultValues: { currentPage: book.currentPage },
  });

  const submit = handleSubmit(({ currentPage }) =>
    // The book page replaces this form once the page is saved. `mutate` then skips its
    // callbacks, but the promise still arrives. Errors are shown in the form.
    updateProgress.mutateAsync(currentPage).then(
      () => toast.success('Page saved'),
      () => undefined,
    ),
  );

  return (
    <form method="post" noValidate onSubmit={submit} className="space-y-3">
      <FormField
        label="I’m on page"
        type="number"
        inputMode="numeric"
        min={0}
        max={book.totalPages}
        hint="The last page marks the book as finished"
        error={formState.errors.currentPage}
        {...register('currentPage', { valueAsNumber: true })}
      />
      {updateProgress.error && <FieldError>{updateProgress.error.message}</FieldError>}
      <Button type="submit" variant="outline" disabled={updateProgress.isPending}>
        {updateProgress.isPending ? 'Saving…' : 'Save page'}
      </Button>
    </form>
  );
}
