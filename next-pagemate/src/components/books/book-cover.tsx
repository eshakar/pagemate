'use client';

import { BookOpen, Newspaper } from 'lucide-react';
import Image from 'next/image';
import { useState } from 'react';
import type { Book } from '@/lib/books';
import { cn } from '@/lib/utils';

type BookCoverProps = { url: string | null; kind?: Book['kind']; className?: string };

/** Decorative: the title is always shown next to it. Falls back to an icon. */
export function BookCover({ url, kind, className }: BookCoverProps) {
  const Icon = kind === 'newspaper' ? Newspaper : BookOpen;
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  return (
    <div
      className={cn(
        'relative flex aspect-2/3 shrink-0 items-center justify-center overflow-hidden rounded-md border-2 bg-background',
        className,
      )}
    >
      {url && url !== failedUrl ? (
        <Image
          src={url}
          alt=""
          fill
          unoptimized
          referrerPolicy="no-referrer"
          className="object-cover"
          onError={() => setFailedUrl(url)}
        />
      ) : (
        <Icon aria-hidden className="size-1/3 text-muted-foreground" />
      )}
    </div>
  );
}
