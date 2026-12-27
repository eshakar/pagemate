import { ButtonLink } from '@/components/button-link';
import { PageShell } from '@/components/page-shell';

export const metadata = { title: 'Page not found' };

export default function NotFound() {
  return (
    <PageShell>
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold">Page not found</h1>
        <p className="text-muted-foreground">The link may be old or mistyped.</p>
        <ButtonLink href="/">Go to home</ButtonLink>
      </div>
    </PageShell>
  );
}
