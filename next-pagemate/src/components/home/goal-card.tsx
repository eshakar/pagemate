import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { Goal } from '@/lib/dashboard';
import { cn } from '@/lib/utils';

const STATUS_TEXT: Record<Goal['status'], string> = {
  done: 'goal reached',
  'on-track': 'on track',
  behind: 'behind',
};

export function GoalCard({ goal }: { goal: Goal }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>
            {goal.year} goal: {goal.target} {goal.target === 1 ? 'book' : 'books'}
          </h2>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div
          role="img"
          aria-label={`${goal.finished} of ${goal.target} books finished`}
          className="grid grid-cols-12 gap-1.5"
        >
          {Array.from({ length: goal.target }, (_, index) => (
            <span
              key={index}
              className={cn(
                'aspect-2/3 rounded-sm border-2 bg-clip-content p-px',
                index < goal.finished && 'bg-primary',
              )}
            />
          ))}
        </div>
        <p className="text-muted-foreground tabular-nums">
          {goal.finished} done · {STATUS_TEXT[goal.status]}
        </p>
      </CardContent>
    </Card>
  );
}
