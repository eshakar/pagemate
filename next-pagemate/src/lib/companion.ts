import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './api-client';
import { DASHBOARD_KEY } from './dashboard';
import type { Language } from './languages';

export type Recap = {
  id: string;
  page: number;
  text: string;
  language: Language;
  hasAudio: boolean;
  createdAt: string;
};

export type ChatMessage = { id: string; question: string; answer: string; createdAt: string };

type Companion = { recap: Recap | null; messages: ChatMessage[] };

export const MAX_QUESTION_LENGTH = 500;

// Below the dashboard key, so it is refreshed whenever a book's page changes: going back in
// a book hides what was written about later pages.
const companionKey = (bookId: string) => [...DASHBOARD_KEY, 'companion', bookId];

export function useCompanion(bookId: string) {
  return useQuery({
    queryKey: companionKey(bookId),
    queryFn: ({ signal }) =>
      api<Companion>(`/companion/books/${encodeURIComponent(bookId)}`, { signal }),
  });
}

/** Both calls return one new item, which `add` puts into the loaded companion. */
function useCompanionMutation<Input, Result>(
  bookId: string,
  mutationFn: (input: Input) => Promise<Result>,
  add: (companion: Companion, result: Result) => Companion,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (result) =>
      queryClient.setQueryData<Companion>(
        companionKey(bookId),
        (companion) => companion && add(companion, result),
      ),
    // A recap may be written but not translated. Then the API still has the English one.
    onError: () => queryClient.invalidateQueries({ queryKey: companionKey(bookId) }),
  });
}

export const useRecap = (bookId: string) =>
  useCompanionMutation(
    bookId,
    () => api<Recap>('/companion/recap', { method: 'POST', body: { bookId } }),
    (companion, recap) => ({ ...companion, recap }),
  );

export const useRecapAudio = (recapId: string) =>
  useMutation({
    mutationFn: () => api<Blob>(`/companion/recap/${recapId}/audio`, { method: 'POST' }),
  });

export const useAsk = (bookId: string) =>
  useCompanionMutation(
    bookId,
    (question: string) =>
      api<ChatMessage>('/companion/ask', { method: 'POST', body: { bookId, question } }),
    (companion, message) => ({ ...companion, messages: [...companion.messages, message] }),
  );
