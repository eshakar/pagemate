'use client';

import { useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { Loading } from '@/components/loading';
import { Button } from '@/components/ui/button';
import { useUser } from '@/lib/user';

/**
 * Shows its children once the user is loaded, and keeps onboarding and the rest of the app
 * apart: `onboarded` says which side of that line the children are on.
 */
export function UserGate({ onboarded, children }: { onboarded: boolean; children: ReactNode }) {
  const router = useRouter();
  const { data: user, isError, refetch } = useUser();
  const isOnboarded = user && user.yearlyBookGoal !== null;
  const isWrongPlace = user !== undefined && isOnboarded !== onboarded;

  useEffect(() => {
    if (isWrongPlace) router.replace(onboarded ? '/onboarding' : '/');
  }, [isWrongPlace, onboarded, router]);

  if (user && !isWrongPlace) return children;
  if (isError && !user) {
    return (
      <div role="alert" className="space-y-3">
        <p>We couldn’t load your account. Check your connection and try again.</p>
        <Button variant="outline" onClick={() => refetch()}>
          Try again
        </Button>
      </div>
    );
  }
  return <Loading />;
}
