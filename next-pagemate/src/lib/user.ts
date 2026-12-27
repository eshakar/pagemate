import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './api-client';
import { DASHBOARD_KEY } from './dashboard';
import type { Language } from './languages';
import { loadPage } from './load-page';

export type User = {
  id: string;
  name: string;
  email: string;
  preferredLanguage: Language;
  dailyGoalMinutes: number;
  /** Null until onboarding is done. */
  yearlyBookGoal: number | null;
  timezone: string;
  createdAt: string;
};

export type Credentials = { email: string; password: string };
export type Registration = Credentials & { name: string };
export type Preferences = Pick<User, 'preferredLanguage' | 'dailyGoalMinutes'> & {
  yearlyBookGoal: number;
};

const browserTimezone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

const USER_KEY = ['user'];

export function useUser() {
  return useQuery({
    queryKey: USER_KEY,
    queryFn: ({ signal }) => api<User>('/auth/me', { signal }),
  });
}

/** For calls that return the user: puts the result straight into the `useUser` cache. */
function useUserMutation<Input>(mutationFn: (input: Input) => Promise<User>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (user) => {
      queryClient.setQueryData(USER_KEY, user);
      void queryClient.invalidateQueries({ queryKey: DASHBOARD_KEY });
    },
  });
}

export const useLogin = () =>
  useUserMutation((body: Credentials) => api<User>('/auth/login', { method: 'POST', body }));

export const useRegister = () =>
  useUserMutation((body: Registration) =>
    api<User>('/auth/register', { method: 'POST', body: { ...body, timezone: browserTimezone() } }),
  );

/** Also saves the current timezone, so a streak follows someone who has moved. */
export const useSavePreferences = () =>
  useUserMutation((body: Partial<Preferences>) =>
    api<User>('/users/me', { method: 'PATCH', body: { ...body, timezone: browserTimezone() } }),
  );

export function useLogout() {
  return useMutation({
    mutationFn: () => api<void>('/auth/logout', { method: 'POST' }),
    onSuccess: () => loadPage('/login'),
  });
}
