import { type QueryClient, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './api-client';
import { DASHBOARD_KEY } from './dashboard';

export const BOOK_STATUSES = ['reading', 'finished', 'wishlist'] as const;
export type BookStatus = (typeof BOOK_STATUSES)[number];

/** A newspaper has no author and 0 pages, and always stays in "reading". */
export type Book = {
  id: string;
  kind: 'book' | 'newspaper';
  title: string;
  author: string;
  coverUrl: string | null;
  totalPages: number;
  currentPage: number;
  status: BookStatus;
  startedAt: string | null;
  finishedAt: string | null;
};

export type NewBook = Pick<Book, 'title' | 'author' | 'totalPages' | 'status'> & {
  coverUrl?: string;
};

/** An Open Library match. Any detail it does not know is null. */
export type BookSearchResult = {
  key: string;
  title: string;
  author: string | null;
  coverUrl: string | null;
  totalPages: number | null;
};

export const MIN_SEARCH_LENGTH = 3;

export const BOOKS_KEY = ['books'];
const listKey = (status: BookStatus) => [...BOOKS_KEY, 'list', status];
const bookKey = (id: string) => [...BOOKS_KEY, 'detail', id];

export function useBooks(status: BookStatus) {
  return useQuery({
    queryKey: listKey(status),
    queryFn: ({ signal }) => api<Book[]>(`/books?status=${status}`, { signal }),
  });
}

export function useBook(id: string) {
  return useQuery({
    queryKey: bookKey(id),
    queryFn: ({ signal }) => api<Book>(`/books/${encodeURIComponent(id)}`, { signal }),
  });
}

export function useBookSearch(query: string) {
  return useQuery({
    queryKey: ['book-search', query],
    queryFn: ({ signal }) =>
      api<BookSearchResult[]>(`/books/search?q=${encodeURIComponent(query)}`, { signal }),
    enabled: query.length >= MIN_SEARCH_LENGTH,
    staleTime: Infinity,
  });
}

/** The library tabs and the home screen both show books. */
function refreshLists(queryClient: QueryClient) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: [...BOOKS_KEY, 'list'] }),
    queryClient.invalidateQueries({ queryKey: DASHBOARD_KEY }),
  ]);
}

/** For calls that return a book: updates that book's page and refreshes the lists. */
function useBookMutation<Input>(mutationFn: (input: Input) => Promise<Book>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (book) => {
      queryClient.setQueryData(bookKey(book.id), book);
      return refreshLists(queryClient);
    },
  });
}

export const useAddBook = () =>
  useBookMutation((body: NewBook) => api<Book>('/books', { method: 'POST', body }));

export const useAddNewspaper = () =>
  useBookMutation((title: string) =>
    api<Book>('/books/newspapers', { method: 'POST', body: { title } }),
  );

export const useUpdateBook = (id: string) =>
  useBookMutation((body: Partial<NewBook>) => api<Book>(`/books/${id}`, { method: 'PATCH', body }));

export const useUpdateProgress = (id: string) =>
  useBookMutation((currentPage: number) =>
    api<Book>(`/books/${id}/progress`, { method: 'PATCH', body: { currentPage } }),
  );

export function useDeleteBook(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api<void>(`/books/${id}`, { method: 'DELETE' }),
    onSuccess: () => refreshLists(queryClient),
  });
}
