'use client';

import { House, LibraryBig, MessageCircle, UserRound } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const ITEMS = [
  { href: '/', label: 'Home', icon: House },
  { href: '/library', label: 'Library', icon: LibraryBig },
  { href: '/companion', label: 'Companion', icon: MessageCircle },
  { href: '/profile', label: 'Profile', icon: UserRound },
];

export function BottomNav() {
  const pathname = usePathname();
  // Nothing to tap by accident while reading.
  if (pathname === '/session') return null;

  return (
    <nav
      aria-label="Main"
      className="sticky bottom-0 border-t-2 bg-background pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="mx-auto grid max-w-lg grid-cols-4">
        {ITEMS.map(({ href, label, icon: Icon }) => {
          const isCurrent = href === '/' ? pathname === '/' : pathname.startsWith(href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={isCurrent ? 'page' : undefined}
                className="flex h-16 flex-col items-center justify-center gap-1 text-xs outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset aria-[current=page]:font-bold"
              >
                <Icon aria-hidden className="size-6" />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
