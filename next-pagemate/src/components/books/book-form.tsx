'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { FormField } from '@/components/form-field';
import { RadioPills } from '@/components/radio-pills';
import { Button } from '@/components/ui/button';
import { FieldError, FieldGroup } from '@/components/ui/field';
import { BOOK_STATUSES } from '@/lib/books';
import { wholeNumber } from '@/lib/form-rules';

const requiredText = (message: string) =>
  z.string().trim().min(1, message).max(300, 'Use at most 300 characters');

/** Same limits as CreateBookDto in the API. */
const schema = z.object({
  title: requiredText('Enter the title'),
  author: requiredText('Enter the author'),
  totalPages: wholeNumber(1, 20_000),
  status: z.enum(BOOK_STATUSES),
});

export type BookFormValues = z.infer<typeof schema>;

const STATUS_OPTIONS = [
  { value: 'reading', label: 'Reading' },
  { value: 'wishlist', label: 'Wishlist' },
  { value: 'finished', label: 'Finished' },
];

type BookFormProps = {
  defaultValues: Partial<BookFormValues>;
  /** Hidden when editing: the book page has its own buttons for moving a book. */
  withStatus?: boolean;
  submitLabel: string;
  isPending: boolean;
  error: Error | null;
  onSubmit: (values: BookFormValues) => void;
};

export function BookForm({
  defaultValues,
  withStatus = false,
  submitLabel,
  isPending,
  error,
  onSubmit,
}: BookFormProps) {
  const { register, handleSubmit, formState } = useForm<BookFormValues>({
    resolver: zodResolver(schema),
    defaultValues,
  });

  return (
    <form method="post" onSubmit={handleSubmit(onSubmit)} noValidate>
      <FieldGroup>
        <FormField label="Title" error={formState.errors.title} {...register('title')} />
        <FormField label="Author" error={formState.errors.author} {...register('author')} />
        <FormField
          label="Number of pages"
          type="number"
          inputMode="numeric"
          min={1}
          hint="See the last page of your copy. A close guess is fine, you can change it later."
          error={formState.errors.totalPages}
          {...register('totalPages', { valueAsNumber: true })}
        />
        {withStatus && (
          <RadioPills legend="Add to" options={STATUS_OPTIONS} {...register('status')} />
        )}
        {error && <FieldError>{error.message}</FieldError>}
        <Button type="submit" size="lg" disabled={isPending}>
          {isPending ? 'Saving…' : submitLabel}
        </Button>
      </FieldGroup>
    </form>
  );
}
