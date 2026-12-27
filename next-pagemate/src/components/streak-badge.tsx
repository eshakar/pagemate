'use client';

import { useDashboard } from '@/lib/dashboard';
import { cn } from '@/lib/utils';

/** The line is solid once today counts, so a dashed one means "read today to keep it". */
export function StreakBadge() {
  const { data } = useDashboard();
  if (!data) return null;
  const { currentStreak, readToday } = data.streak;

  return (
    <p
      className={cn(
        'flex h-8 items-center rounded-full border-2 px-3 text-xs font-bold tabular-nums',
        readToday ? 'sketch' : 'border-dashed',
      )}
    >
      {currentStreak}-day streak
      {!readToday && <span className="sr-only">, read today to keep it going</span>}
    </p>
  );
}
