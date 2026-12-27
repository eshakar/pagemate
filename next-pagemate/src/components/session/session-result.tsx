import { Flame } from 'lucide-react';
import { ButtonLink } from '@/components/button-link';
import { daysLabel } from '@/lib/dashboard';
import type { EndedSession } from '@/lib/sessions';

export function SessionResult({ result: { session, book, streak } }: { result: EndedSession }) {
  const pages = Math.max(0, (session.endPage ?? 0) - session.startPage);
  const isNewspaper = book.kind === 'newspaper';
  const minutes = Math.floor(session.durationMinutes);

  return (
    <div role="status" className="space-y-6 py-8 text-center">
      <Flame
        aria-hidden
        className={`mx-auto size-14 ${streak.readToday ? 'fill-primary text-primary' : 'text-muted-foreground'}`}
      />
      <div className="space-y-2">
        <h1 className="text-3xl font-semibold text-balance">
          {book.status === 'finished'
            ? `You finished ${book.title}`
            : streak.readToday
              ? `${daysLabel(streak.currentStreak)} in a row`
              : 'Session saved'}
        </h1>
        <p className="text-muted-foreground tabular-nums">
          {minutes < 1 ? 'Under a minute' : `${minutes} min`}
          {!isNewspaper && ` · ${pages} ${pages === 1 ? 'page' : 'pages'}`}
        </p>
        {!streak.readToday && (
          <p className="text-muted-foreground">Read for at least a minute to count today.</p>
        )}
      </div>
      <ButtonLink href="/" className="h-12 w-full text-base">
        Done
      </ButtonLink>
    </div>
  );
}
