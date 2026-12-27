'use client';

import { useRouter } from 'next/navigation';
import { PreferencesForm } from '@/components/preferences-form';

export function Onboarding() {
  const router = useRouter();
  return (
    <PreferencesForm
      defaultValues={{ preferredLanguage: 'en', dailyGoalMinutes: 10, yearlyBookGoal: 12 }}
      submitLabel="Start reading"
      onSaved={() => router.replace('/')}
    />
  );
}
