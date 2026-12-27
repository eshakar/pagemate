'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { FormField } from '@/components/form-field';
import { LanguageSelect } from '@/components/language-select';
import { Button } from '@/components/ui/button';
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { wholeNumber } from '@/lib/form-rules';
import { LANGUAGE_GROUPS } from '@/lib/languages';
import { type Preferences, useSavePreferences } from '@/lib/user';

const LANGUAGES = LANGUAGE_GROUPS.flatMap(({ languages }) => languages.map(({ code }) => code));

/** Same limits as UpdateUserDto in the API. */
const schema = z.object({
  preferredLanguage: z.enum(LANGUAGES),
  dailyGoalMinutes: wholeNumber(1, 240),
  yearlyBookGoal: wholeNumber(1, 365),
});

type PreferencesFormProps = {
  defaultValues: Preferences;
  submitLabel: string;
  onSaved?: () => void;
};

export function PreferencesForm({ defaultValues, submitLabel, onSaved }: PreferencesFormProps) {
  const save = useSavePreferences();
  const { register, handleSubmit, formState } = useForm({
    resolver: zodResolver(schema),
    defaultValues,
  });

  const submit = handleSubmit((values) =>
    save.mutate(values, {
      onSuccess: () => {
        toast.success('Preferences saved');
        onSaved?.();
      },
    }),
  );

  return (
    <form method="post" onSubmit={submit} noValidate>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="preferredLanguage">Language for recaps</FieldLabel>
          <LanguageSelect id="preferredLanguage" {...register('preferredLanguage')} />
        </Field>
        <FormField
          label="Minutes to read each day"
          type="number"
          inputMode="numeric"
          min={1}
          max={240}
          hint="Ten minutes is a good start"
          error={formState.errors.dailyGoalMinutes}
          {...register('dailyGoalMinutes', { valueAsNumber: true })}
        />
        <FormField
          label="Books to finish this year"
          type="number"
          inputMode="numeric"
          min={1}
          max={365}
          hint="Twelve means one a month"
          error={formState.errors.yearlyBookGoal}
          {...register('yearlyBookGoal', { valueAsNumber: true })}
        />
        {save.error && <FieldError>{save.error.message}</FieldError>}
        <Button type="submit" size="lg" disabled={save.isPending}>
          {save.isPending ? 'Saving…' : submitLabel}
        </Button>
      </FieldGroup>
    </form>
  );
}
