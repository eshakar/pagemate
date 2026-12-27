import type { ReactNode } from 'react';
import { UserGate } from '@/components/auth/user-gate';
import { BottomNav } from '@/components/bottom-nav';
import { PageShell } from '@/components/page-shell';
import { StreakBadge } from '@/components/streak-badge';

/** Every page in this folder needs a logged-in user who has finished onboarding. */
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <PageShell actions={<StreakBadge />}>
        <UserGate onboarded>{children}</UserGate>
      </PageShell>
      <BottomNav />
    </>
  );
}
