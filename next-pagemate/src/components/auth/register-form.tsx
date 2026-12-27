'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { FormField } from '@/components/form-field';
import { Button } from '@/components/ui/button';
import { FieldError, FieldGroup } from '@/components/ui/field';
import { loadPage } from '@/lib/load-page';
import { useRegister } from '@/lib/user';

/** Same rules as RegisterDto in the API. */
const schema = z.object({
  name: z.string().trim().min(1, 'Enter your name').max(80, 'Use at most 80 characters'),
  email: z.string().trim().pipe(z.email('Enter a valid email address')),
  password: z
    .string()
    .min(8, 'Use at least 8 characters')
    .refine((value) => new TextEncoder().encode(value).length <= 72, 'Use a shorter password'),
});

export function RegisterForm() {
  const signUp = useRegister();
  const { register, handleSubmit, formState } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { name: '', email: '', password: '' },
  });

  const submit = handleSubmit((values) =>
    signUp.mutate(values, { onSuccess: () => loadPage('/onboarding') }),
  );

  return (
    <form method="post" onSubmit={submit} noValidate>
      <FieldGroup>
        <FormField
          label="Name"
          autoComplete="name"
          error={formState.errors.name}
          {...register('name')}
        />
        <FormField
          label="Email"
          type="email"
          autoComplete="email"
          error={formState.errors.email}
          {...register('email')}
        />
        <FormField
          label="Password"
          type="password"
          autoComplete="new-password"
          hint="At least 8 characters"
          error={formState.errors.password}
          {...register('password')}
        />
        {signUp.error && <FieldError>{signUp.error.message}</FieldError>}
        <Button type="submit" size="lg" disabled={signUp.isPending}>
          {signUp.isPending ? 'Creating account…' : 'Create account'}
        </Button>
      </FieldGroup>
    </form>
  );
}
