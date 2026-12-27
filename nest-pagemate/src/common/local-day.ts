const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** The calendar day at a moment in a timezone, as "YYYY-MM-DD". These sort correctly as text. */
export function localDay(date: Date, timezone: string): string {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const get = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value;
  return `${get('year')}-${get('month')}-${get('day')}`;
}

/** Whole calendar days between two "YYYY-MM-DD" days. Clock changes do not affect it. */
export function daysBetween(from: string, to: string): number {
  return (Date.parse(to) - Date.parse(from)) / MS_PER_DAY;
}
