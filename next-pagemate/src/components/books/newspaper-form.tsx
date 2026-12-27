'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { FormField } from '@/components/form-field';
import { Button } from '@/components/ui/button';
import { FieldError, FieldGroup } from '@/components/ui/field';
import { NEWSPAPER_SITES } from '@/lib/newspaper-sites';
import { useNewspapers } from '@/lib/reading';

const schema = z.object({
  title: z.string().trim().min(1, 'Enter the name').max(300, 'Use at most 300 characters'),
});

type NewspaperFormProps = {
  defaultTitle?: string;
  submitLabel: string;
  isPending: boolean;
  error: Error | null;
  onSubmit: (title: string) => void;
};

export function NewspaperForm({
  defaultTitle = '',
  submitLabel,
  isPending,
  error,
  onSubmit,
}: NewspaperFormProps) {
  const { data: newspapers } = useNewspapers();
  const { register, handleSubmit, formState } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { title: defaultTitle },
  });

  return (
    <form method="post" noValidate onSubmit={handleSubmit(({ title }) => onSubmit(title))}>
      <FieldGroup>
        <FormField
          label="Name of the newspaper"
          list="newspapers"
          autoComplete="off"
          hint="PageMate can open the ones in the list. Any other works for the timer."
          error={formState.errors.title}
          {...register('title')}
        />
        <datalist id="newspapers">
          {[...(newspapers ?? []), ...Object.keys(NEWSPAPER_SITES)].sort().map((name) => (
            <option key={name} value={name} />
          ))}
        </datalist>
        {error && <FieldError>{error.message}</FieldError>}
        <Button type="submit" size="lg" disabled={isPending}>
          {isPending ? 'Saving…' : submitLabel}
        </Button>
      </FieldGroup>
    </form>
  );
}
