'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { FormField } from '@/components/form-field';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Textarea } from '@/components/ui/textarea';
import { wholeNumber } from '@/lib/form-rules';
import type { SavedSession } from '@/lib/saved-session';
import { type EndedSession, useEndSession } from '@/lib/sessions';

type LogSessionFormProps = {
  session: SavedSession;
  heading: string;
  activeSeconds: number;
  onLogged: (result: EndedSession) => void;
};

export function LogSessionForm({ session, heading, activeSeconds, onLogged }: LogSessionFormProps) {
  const endSession = useEndSession();
  const { totalPages, kind } = session.book;
  const isNewspaper = kind === 'newspaper';
  const { register, handleSubmit, formState } = useForm({
    resolver: zodResolver(
      z.object({
        endPage: wholeNumber(0, totalPages),
        notes: z.string().max(2000, 'Use at most 2000 characters'),
      }),
    ),
    defaultValues: { endPage: session.startPage, notes: '' },
  });

  const submit = handleSubmit((values) =>
    endSession.mutate(
      {
        id: session.id,
        activeSeconds,
        notes: values.notes,
        endPage: isNewspaper ? undefined : values.endPage,
      },
      { onSuccess: onLogged },
    ),
  );

  return (
    <form method="post" onSubmit={submit} noValidate className="space-y-6">
      <h1 className="text-2xl font-semibold">{heading}</h1>
      <FieldGroup>
        {!isNewspaper && (
          <FormField
            label="I’m on page"
            type="number"
            inputMode="numeric"
            min={0}
            max={totalPages}
            hint={`The book has ${totalPages} pages`}
            error={formState.errors.endPage}
            {...register('endPage', { valueAsNumber: true })}
          />
        )}
        <Field data-invalid={!!formState.errors.notes}>
          <FieldLabel htmlFor="notes">Note (optional)</FieldLabel>
          <Textarea
            id="notes"
            rows={3}
            aria-describedby="notes-hint"
            aria-invalid={!!formState.errors.notes}
            {...register('notes')}
          />
          <FieldDescription id="notes-hint">
            {isNewspaper
              ? 'What did you read about?'
              : 'What just happened? It helps you pick up the thread next time.'}
          </FieldDescription>
          <FieldError>{formState.errors.notes?.message}</FieldError>
        </Field>
        {endSession.error && <FieldError>{endSession.error.message}</FieldError>}
        <Button type="submit" className="h-12 text-base" disabled={endSession.isPending}>
          {endSession.isPending ? 'Saving…' : 'Save session'}
        </Button>
      </FieldGroup>
    </form>
  );
}
