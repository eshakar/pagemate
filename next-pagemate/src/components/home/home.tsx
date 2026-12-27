'use client';

import { Loading } from '@/components/loading';
import { Button } from '@/components/ui/button';
import { useDashboard } from '@/lib/dashboard';
import { useUser } from '@/lib/user';
import { CompanionCard } from './companion-card';
import { GoalCard } from './goal-card';
import { NewspapersCard } from './newspapers-card';
import { TodayCard } from './today-card';

export function Home() {
  const { data: user } = useUser();
  const { data: dashboard, isError, refetch } = useDashboard();
  if (!user) return null;

  return (
    <div className="space-y-4">
      <h1 className="-mt-5 pb-2 text-muted-foreground wrap-anywhere">
        {greeting()}, {user.name}
      </h1>
      {dashboard ? (
        <>
          <TodayCard book={dashboard.todaysBook} user={user} />
          {dashboard.todaysBook && <CompanionCard book={dashboard.todaysBook} />}
          {dashboard.goal && <GoalCard goal={dashboard.goal} />}
          <NewspapersCard user={user} />
        </>
      ) : isError ? (
        <div role="alert" className="space-y-3">
          <p>We couldn’t load your reading.</p>
          <Button variant="outline" onClick={() => refetch()}>
            Try again
          </Button>
        </div>
      ) : (
        <Loading />
      )}
    </div>
  );
}

function greeting(): string {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return 'Good morning';
  if (hour >= 12 && hour < 17) return 'Good afternoon';
  return 'Good evening';
}
