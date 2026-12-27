import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import type { User } from '@/lib/user';
import { TodayCard } from './today-card';

it('takes a newcomer straight to adding a book', () => {
  render(<TodayCard book={null} user={{} as User} />);
  expect(screen.getByRole('link', { name: 'Add a book' }).getAttribute('href')).toBe(
    '/library?add=1',
  );
});
