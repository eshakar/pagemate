import type { Metadata } from 'next';
import { Providers } from '@/components/providers';
import '@fontsource/dejavu-sans/400.css';
import '@fontsource/dejavu-sans/700.css';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'PageMate', template: '%s · PageMate' },
  description: 'Read more, ten minutes a day.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
