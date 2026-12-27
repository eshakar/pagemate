import type { ComponentProps } from 'react';
import type { FieldError as FormFieldError } from 'react-hook-form';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';

type FormFieldProps = ComponentProps<typeof Input> & {
  name: string;
  label: string;
  hint?: string;
  error?: FormFieldError;
};

/** Labelled input whose hint and error are announced by screen readers. */
export function FormField({ name, label, hint, error, ...inputProps }: FormFieldProps) {
  const noteId = `${name}-note`;
  return (
    <Field data-invalid={!!error}>
      <FieldLabel htmlFor={name}>{label}</FieldLabel>
      <Input
        id={name}
        name={name}
        aria-invalid={!!error}
        aria-describedby={hint || error ? noteId : undefined}
        {...inputProps}
      />
      {error ? (
        <FieldError id={noteId}>{error.message}</FieldError>
      ) : (
        hint && <FieldDescription id={noteId}>{hint}</FieldDescription>
      )}
    </Field>
  );
}
