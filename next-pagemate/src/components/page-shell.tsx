import Link from 'next/link';
import type { ReactNode } from 'react';

/** Page frame: top bar with the app name and optional actions, then the page content. */
export function PageShell({ actions, children }: { actions?: ReactNode; children: ReactNode }) {
  return (
    <>
      <header>
        <div className="mx-auto flex w-full max-w-lg items-center justify-between px-4 pt-6">
          <Link href="/" className="text-2xl font-bold">
            PageMate
          </Link>
          {actions}
        </div>
      </header>
      <main className="mx-auto w-full max-w-lg flex-1 px-4 pt-6 pb-8">{children}</main>
    </>
  );
}
