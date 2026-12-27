'use client';

import { toast } from 'sonner';
import { LanguageSelect } from '@/components/language-select';
import type { Language } from '@/lib/languages';
import { useSavePreferences, useUser } from '@/lib/user';

/** Changes the language of recaps. The choice is saved to the account. */
export function LanguageSwitch({ onChange }: { onChange?: () => void }) {
  const { data: user } = useUser();
  const save = useSavePreferences();
  // Shows the chosen language at once, and falls back to the saved one if saving fails.
  const current = save.isPending ? save.variables.preferredLanguage : user?.preferredLanguage;
  if (!current) return null;

  return (
    <LanguageSelect
      aria-label="Recap language"
      className="h-9 w-auto border-0 px-1 text-sm"
      value={current}
      disabled={save.isPending}
      onChange={(event) =>
        save.mutate(
          { preferredLanguage: event.target.value as Language },
          { onSuccess: onChange, onError: (error) => toast.error(error.message) },
        )
      }
    />
  );
}
