import type { ReactNode } from 'react';
import { PageShell } from '@/components/page-shell';

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <PageShell>
      <div className="mx-auto max-w-sm space-y-6">{children}</div>
    </PageShell>
  );
}
