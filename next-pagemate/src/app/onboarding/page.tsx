import type { Metadata } from 'next';
import { LogoutButton } from '@/components/auth/logout-button';
import { Onboarding } from '@/components/auth/onboarding';
import { UserGate } from '@/components/auth/user-gate';
import { PageShell } from '@/components/page-shell';

export const metadata: Metadata = { title: 'Set your goal' };

export default function OnboardingPage() {
  return (
    <PageShell actions={<LogoutButton />}>
      <UserGate onboarded={false}>
        <div className="mx-auto max-w-sm space-y-6">
          <div className="space-y-1">
            <h1 className="text-2xl font-semibold">Set your reading goal</h1>
            <p className="text-muted-foreground">You can change these later.</p>
          </div>
          <Onboarding />
        </div>
      </UserGate>
    </PageShell>
  );
}
