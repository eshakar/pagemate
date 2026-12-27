import type { ComponentProps } from 'react';
import { LANGUAGE_GROUPS } from '@/lib/languages';
import { cn } from '@/lib/utils';

/** The browser's own select, which phones show as a large list that is easy to scroll. */
export function LanguageSelect({ className, ...props }: ComponentProps<'select'>) {
  return (
    <select
      className={cn(
        'h-11 w-full min-w-0 rounded-lg border-2 border-input bg-background px-2.5 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50',
        className,
      )}
      {...props}
    >
      {LANGUAGE_GROUPS.map(({ label, languages }) => (
        <optgroup key={label} label={label}>
          {languages.map(({ code, name, english }) => (
            <option key={code} value={code}>
              {name === english ? name : `${name} · ${english}`}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  );
}
