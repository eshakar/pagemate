'use client';

import { LogoutButton } from '@/components/auth/logout-button';
import { PreferencesForm } from '@/components/preferences-form';
import { daysLabel, useDashboard } from '@/lib/dashboard';
import { useUser } from '@/lib/user';

export function Profile() {
  const { data: user } = useUser();
  const { data: dashboard } = useDashboard();
  if (!user || user.yearlyBookGoal === null) return null;

  return (
    <div className="space-y-8">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold wrap-anywhere">{user.name}</h1>
          <p className="wrap-anywhere text-muted-foreground">{user.email}</p>
        </div>
        <LogoutButton />
      </div>

      {dashboard && (
        <dl className="grid grid-cols-2 divide-x-2 rounded-xl border-2 text-center">
          <Stat label="Current streak" value={daysLabel(dashboard.streak.currentStreak)} />
          <Stat label="Longest streak" value={daysLabel(dashboard.streak.longestStreak)} />
        </dl>
      )}

      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Reading goals</h2>
        <PreferencesForm
          defaultValues={{
            preferredLanguage: user.preferredLanguage,
            dailyGoalMinutes: user.dailyGoalMinutes,
            yearlyBookGoal: user.yearlyBookGoal,
          }}
          submitLabel="Save changes"
        />
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col-reverse p-4">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-xl font-semibold tabular-nums">{value}</dd>
    </div>
  );
}
