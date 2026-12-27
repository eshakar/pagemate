import type { ComponentProps } from 'react';
import { FieldLegend, FieldSet } from '@/components/ui/field';

type RadioPillsProps = Omit<ComponentProps<'input'>, 'type' | 'value'> & {
  legend: string;
  options: readonly { value: string; label: string; lang?: string }[];
};

/** A row of equal-width choices. Pass React Hook Form's `register()` result as props. */
export function RadioPills({ legend, options, ...inputProps }: RadioPillsProps) {
  return (
    <FieldSet>
      <FieldLegend variant="label">{legend}</FieldLegend>
      <div className="grid auto-cols-fr grid-flow-col gap-2">
        {options.map(({ value, label, lang }) => (
          <label
            key={value}
            lang={lang}
            className="flex h-11 cursor-pointer items-center justify-center rounded-full border-2 text-sm font-bold has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
          >
            <input {...inputProps} type="radio" value={value} className="sr-only" />
            {label}
          </label>
        ))}
      </div>
    </FieldSet>
  );
}
