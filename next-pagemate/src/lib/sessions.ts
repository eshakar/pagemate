import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from './api-client';
import { type Book, BOOKS_KEY } from './books';
import { DASHBOARD_KEY, type Streak } from './dashboard';

export type ReadingSession = {
  id: string;
  bookId: string;
  startedAt: string;
  endedAt: string | null;
  durationMinutes: number;
  startPage: number;
  endPage: number | null;
  notes: string | null;
};

export type EndedSession = { session: ReadingSession; book: Book; streak: Streak };

type EndSessionInput = { id: string; endPage?: number; activeSeconds: number; notes?: string };

/** Both calls can change the book, the streak and the goal, so they refresh all of them. */
function useSessionMutation<Input, Result>(mutationFn: (input: Input) => Promise<Result>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: BOOKS_KEY });
      void queryClient.invalidateQueries({ queryKey: DASHBOARD_KEY });
    },
  });
}

export const useStartSession = () =>
  useSessionMutation((bookId: string) =>
    api<ReadingSession>('/sessions/start', { method: 'POST', body: { bookId } }),
  );

export const useEndSession = () =>
  useSessionMutation(({ id, ...body }: EndSessionInput) =>
    api<EndedSession>(`/sessions/${id}/end`, { method: 'POST', body }),
  );
