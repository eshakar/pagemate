import { Progress } from '@/components/ui/progress';
import type { Book } from '@/lib/books';

export function BookProgress({ book }: { book: Book }) {
  // Rounded down, so 100% always means the last page.
  const percent = Math.floor((book.currentPage / book.totalPages) * 100);
  return (
    <div className="space-y-1.5">
      <p className="text-sm text-muted-foreground tabular-nums">
        Page {book.currentPage} of {book.totalPages}
      </p>
      <Progress value={percent} aria-label={`Progress in ${book.title}`} />
    </div>
  );
}
