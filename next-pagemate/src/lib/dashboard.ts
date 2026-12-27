import { useQuery } from '@tanstack/react-query';
import { api } from './api-client';
import type { Book } from './books';

export type Streak = {
  currentStreak: number;
  longestStreak: number;
  lastReadDate: string | null;
  readToday: boolean;
};

export type Goal = {
  year: number;
  target: number;
  finished: number;
  status: 'done' | 'on-track' | 'behind';
};

export type Dashboard = {
  todaysBook: Book | null;
  streak: Streak;
  goal: Goal | null;
};

/** Refresh this after anything that changes books, sessions or goals. */
export const DASHBOARD_KEY = ['dashboard'];

export function useDashboard() {
  return useQuery({
    queryKey: DASHBOARD_KEY,
    queryFn: ({ signal }) => api<Dashboard>('/dashboard', { signal }),
  });
}

export const daysLabel = (days: number) => `${days} ${days === 1 ? 'day' : 'days'}`;
