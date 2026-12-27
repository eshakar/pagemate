const block = 'rounded-xl bg-muted motion-safe:animate-pulse';

/** Grey shapes where the content will appear. Screen readers hear "Loading". */
export function Loading() {
  return (
    <div role="status" className="space-y-4">
      <span className="sr-only">Loading…</span>
      <div className={`${block} h-7 w-2/5`} />
      <div className={`${block} h-32`} />
      <div className={`${block} h-32`} />
    </div>
  );
}
