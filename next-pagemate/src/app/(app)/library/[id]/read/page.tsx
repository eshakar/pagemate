import type { Metadata } from 'next';
import { ReadScreen } from '@/components/reading/read-screen';

export const metadata: Metadata = { title: 'Read' };

export default async function ReadPage({ params }: PageProps<'/library/[id]/read'>) {
  const { id } = await params;
  return <ReadScreen id={id} />;
}
