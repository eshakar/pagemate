import { daysBetween } from '../common/local-day';

export const GOAL_STATUSES = ['done', 'on-track', 'behind'] as const;
export type GoalStatus = (typeof GOAL_STATUSES)[number];

type GoalInput = {
  target: number;
  finished: number;
  /** Days are "YYYY-MM-DD" in the user's timezone. */
  joinedOn: string;
  today: string;
};

/**
 * Compares the finished books with an even pace through the year. In the year someone joins,
 * the pace starts on that day, so nobody is behind from the first minute.
 */
export function goalStatus({ target, finished, joinedOn, today }: GoalInput): GoalStatus {
  if (finished >= target) return 'done';

  const year = today.slice(0, 4);
  const firstOfJanuary = `${year}-01-01`;
  const paceStart = joinedOn > firstOfJanuary ? joinedOn : firstOfJanuary;
  const totalDays = daysBetween(paceStart, `${year}-12-31`) + 1;
  const passedDays = daysBetween(paceStart, today);

  const expected = Math.floor((target * passedDays) / totalDays);
  return finished >= expected ? 'on-track' : 'behind';
}
