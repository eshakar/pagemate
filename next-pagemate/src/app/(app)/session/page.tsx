import type { Metadata } from 'next';
import { SessionScreen } from '@/components/session/session-screen';

export const metadata: Metadata = { title: 'Reading session' };

export default function SessionPage() {
  return <SessionScreen />;
}
