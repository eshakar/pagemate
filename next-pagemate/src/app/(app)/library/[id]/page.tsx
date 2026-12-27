import type { Metadata } from 'next';
import { BookDetail } from '@/components/books/book-detail';

export const metadata: Metadata = { title: 'Book' };

export default async function BookPage({ params }: PageProps<'/library/[id]'>) {
  const { id } = await params;
  return <BookDetail id={id} />;
}
