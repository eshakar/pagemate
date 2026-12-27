import type { Book, BookStatus } from './book.schema';

export type BookState = Pick<
  Book,
  'status' | 'currentPage' | 'totalPages' | 'startedAt' | 'finishedAt'
>;

/** Moves a book to another shelf and keeps its page and dates in line with that. */
export function changeStatus(book: BookState, status: BookStatus, now: Date): BookState {
  if (status === book.status) return { ...book };

  switch (status) {
    case 'finished':
      return {
        ...book,
        status,
        currentPage: book.totalPages,
        startedAt: book.startedAt ?? now,
        finishedAt: now,
      };
    case 'reading': {
      // Leaving "finished" means reading the book again from the start.
      const isRereading = book.status === 'finished';
      return {
        ...book,
        status,
        currentPage: isRereading ? 0 : book.currentPage,
        startedAt: isRereading ? now : (book.startedAt ?? now),
        finishedAt: null,
      };
    }
    case 'wishlist':
      return { ...book, status, currentPage: 0, startedAt: null, finishedAt: null };
  }
}

/** Records the page the reader is on. Reaching the last page finishes the book. */
export function changePage(book: BookState, currentPage: number, now: Date): BookState {
  if (currentPage >= book.totalPages) return changeStatus(book, 'finished', now);
  return { ...changeStatus(book, 'reading', now), currentPage };
}

/** Corrects the page count. A finished book stays finished, on its new last page. */
export function changeTotalPages(book: BookState, totalPages: number): BookState {
  const currentPage = book.status === 'finished' ? totalPages : book.currentPage;
  return { ...book, totalPages, currentPage };
}
