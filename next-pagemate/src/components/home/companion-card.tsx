'use client';

import { ButtonLink } from '@/components/button-link';
import { LanguageSwitch } from '@/components/language-switch';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FieldError } from '@/components/ui/field';
import type { Book } from '@/lib/books';
import { useCompanion, useRecap } from '@/lib/companion';
import { RecapAudio } from './recap-audio';

export function CompanionCard({ book }: { book: Book }) {
  const { data } = useCompanion(book.id);
  const recap = useRecap(book.id);
  const hasStarted = book.currentPage > 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>AI companion</h2>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div aria-live="polite" aria-busy={recap.isPending}>
          {data?.recap ? (
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground tabular-nums">
                Up to page {data.recap.page}
              </p>
              <p
                lang={data.recap.language}
                dir="auto"
                className="whitespace-pre-line wrap-anywhere"
              >
                “{data.recap.text}”
              </p>
            </div>
          ) : (
            <p className="text-muted-foreground">
              {hasStarted
                ? 'Get a short reminder of the story so far, without spoilers.'
                : 'Read a few pages first, then ask for a recap.'}
            </p>
          )}
        </div>
        {data?.recap?.hasAudio && <RecapAudio key={data.recap.id} recapId={data.recap.id} />}
        {recap.error && <FieldError>{recap.error.message}</FieldError>}
        <div className="grid grid-cols-2 gap-3">
          <Button
            variant="outline"
            className="px-2 text-xs"
            disabled={!hasStarted || recap.isPending}
            onClick={() => recap.mutate(undefined)}
          >
            {recap.isPending ? 'Writing…' : 'Recap where I left'}
          </Button>
          <ButtonLink
            href={`/companion?book=${book.id}`}
            variant="outline"
            className="px-2 text-xs"
          >
            Ask a question
          </ButtonLink>
        </div>
        <div className="flex items-center gap-1 text-muted-foreground">
          <span aria-hidden>Language:</span>
          {/* An open recap follows the language. Without one there is nothing to translate yet. */}
          <LanguageSwitch onChange={() => data?.recap && recap.mutate(undefined)} />
        </div>
      </CardContent>
    </Card>
  );
}
