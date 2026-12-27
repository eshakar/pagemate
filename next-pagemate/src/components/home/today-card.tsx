import Link from 'next/link';
import { ButtonLink } from '@/components/button-link';
import { BookCover } from '@/components/books/book-cover';
import { BookProgress } from '@/components/books/book-progress';
import { StartSessionButton } from '@/components/session/start-session-button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { Book } from '@/lib/books';
import type { User } from '@/lib/user';

export function TodayCard({ book, user }: { book: Book | null; user: User }) {
  return (
    <Card className="border-[3px]">
      <CardHeader>
        <CardTitle>
          <h2>Today’s session</h2>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {book ? (
          <>
            <Link
              href={`/library/${book.id}`}
              className="flex gap-4 rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <BookCover url={book.coverUrl} className="w-22 self-start" />
              <div className="min-w-0 flex-1 space-y-1">
                <p className="line-clamp-2 text-lg leading-snug font-bold wrap-anywhere">
                  {book.title}
                </p>
                <p className="line-clamp-1 text-muted-foreground">{book.author}</p>
                <div className="pt-2">
                  <BookProgress book={book} />
                </div>
              </div>
            </Link>
            <StartSessionButton book={book} user={user} className="h-14 w-full text-lg" />
          </>
        ) : (
          <>
            <p className="text-muted-foreground">
              Add the book you’re reading, then start your first session.
            </p>
            <ButtonLink href="/library?add=1" className="h-14 w-full text-lg">
              Add a book
            </ButtonLink>
          </>
        )}
      </CardContent>
    </Card>
  );
}
