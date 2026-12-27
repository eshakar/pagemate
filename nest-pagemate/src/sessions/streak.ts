import { daysBetween } from '../common/local-day';

export type Streak = {
  currentStreak: number;
  longestStreak: number;
  /** "YYYY-MM-DD" in the user's timezone. */
  lastReadDate: string | null;
};

/**
 * Works out the streak from the days that count.
 *
 * The current streak survives until a full day is missed: if the last reading day was
 * yesterday, the user can still read today. After that it is 0.
 *
 * @param days unique "YYYY-MM-DD" days, oldest first
 * @param today the current day in the same timezone
 */
export function computeStreak(days: string[], today: string): Streak {
  let run = 0;
  let longestStreak = 0;
  let lastReadDate: string | null = null;

  for (const day of days) {
    const isNextDay = lastReadDate !== null && daysBetween(lastReadDate, day) === 1;
    run = isNextDay ? run + 1 : 1;
    longestStreak = Math.max(longestStreak, run);
    lastReadDate = day;
  }

  const isAlive = lastReadDate !== null && daysBetween(lastReadDate, today) <= 1;
  return { currentStreak: isAlive ? run : 0, longestStreak, lastReadDate };
}
