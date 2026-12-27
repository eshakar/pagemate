'use client';

import Link from 'next/link';
import { StartSessionButton } from '@/components/session/start-session-button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useBooks } from '@/lib/books';
import type { User } from '@/lib/user';

/** Newspapers have a card of their own, so that they never push the current book off the page. */
export function NewspapersCard({ user }: { user: User }) {
  const { data } = useBooks('reading');
  const newspapers = data?.filter(({ kind }) => kind === 'newspaper') ?? [];
  if (newspapers.length === 0) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>Newspapers</h2>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="space-y-3">
          {newspapers.map((paper) => (
            <li key={paper.id} className="flex items-center justify-between gap-3">
              <Link
                href={`/library/${paper.id}`}
                className="line-clamp-2 min-w-0 rounded-md font-medium wrap-anywhere outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                {paper.title}
              </Link>
              <StartSessionButton book={paper} user={user} variant="outline" />
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
