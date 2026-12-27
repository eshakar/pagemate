import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Companion } from '@/components/companion/companion';

export const metadata: Metadata = { title: 'Companion' };

export default function CompanionPage() {
  return (
    <Suspense>
      <Companion />
    </Suspense>
  );
}
