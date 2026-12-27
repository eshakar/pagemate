'use client';

import { PageShell } from '@/components/page-shell';
import { Button } from '@/components/ui/button';

/** Shown when a page crashes. Failed requests are handled where they happen. */
export default function ErrorPage({ retry }: { error: Error; retry: () => void }) {
  return (
    <PageShell>
      <div role="alert" className="space-y-4">
        <h1 className="text-2xl font-semibold">Something went wrong</h1>
        <p className="text-muted-foreground">Your reading is saved. Try to open the page again.</p>
        <Button onClick={retry}>Try again</Button>
      </div>
    </PageShell>
  );
}
