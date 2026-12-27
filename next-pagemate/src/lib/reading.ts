import { useQuery } from '@tanstack/react-query';
import { api } from './api-client';

/** A free scan at the Internet Archive, or a preview at Google Books. */
export type Edition = {
  id: string;
  url: string;
  isPreview: boolean;
  title: string;
  author: string | null;
  language: string | null;
  year: number | null;
};

export type Article = {
  title: string;
  url: string;
  author: string | null;
  summary: string;
  publishedAt: string | null;
  /** Empty when only the paper's own site may show the whole article. */
  paragraphs: string[];
};

export type News = { language: string; licence: string | null; articles: Article[] };

/** The names of the newspapers that can be read here. */
export const useNewspapers = () =>
  useQuery({
    queryKey: ['newspapers'],
    queryFn: ({ signal }) => api<string[]>('/books/newspapers', { signal }),
    staleTime: Infinity,
  });

export const useEditions = (bookId: string) =>
  useQuery({
    queryKey: ['editions', bookId],
    queryFn: ({ signal }) => api<Edition[]>(`/books/${bookId}/editions`, { signal }),
    staleTime: Infinity,
  });

export const useNews = (bookId: string) =>
  useQuery({
    queryKey: ['news', bookId],
    queryFn: ({ signal }) => api<News>(`/books/${bookId}/articles`, { signal }),
    staleTime: 10 * 60_000,
  });
