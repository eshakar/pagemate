import type { DashboardDto } from '../src/dashboard/dashboard.dto';
import { DEMO, seedDemo } from '../src/seed';
import { startTestApp, type TestApp } from './test-app';

describe('Demo data', () => {
  let t: TestApp;

  beforeAll(async () => {
    t = await startTestApp();
  });
  afterAll(() => t.stop());

  const dashboard = async () => {
    const browser = t.browser();
    await browser.post('/auth/login').send(DEMO).expect(200);
    return (await browser.get('/dashboard').expect(200)).body as DashboardDto;
  };

  it('shows a book, a streak that can grow today, and finished books', async () => {
    await seedDemo(t.app);
    expect(await dashboard()).toMatchObject({
      todaysBook: { title: 'Pather Panchali', currentPage: 120 },
      streak: { currentStreak: 6, longestStreak: 9, readToday: false },
      goal: { target: 6, finished: 3 },
    });
  });

  it('can run again without touching other accounts', async () => {
    const asha = await t.signUp();
    const book = { title: 'Emma', author: 'Jane Austen', totalPages: 474, status: 'reading' };
    await asha.post('/books').send(book).expect(201);
    const before = await t.count('books');

    await seedDemo(t.app);
    expect(await t.count('users')).toBe(2);
    expect(await t.count('books')).toBe(before);
    expect((await asha.get('/books').expect(200)).body).toHaveLength(1);
    expect((await dashboard()).streak.currentStreak).toBe(6);
  });

  it('works on the first day of a year', async () => {
    const newYear = new Date(new Date().getFullYear(), 0, 1, 9);
    await expect(seedDemo(t.app, newYear)).resolves.toBeUndefined();
  });
});
