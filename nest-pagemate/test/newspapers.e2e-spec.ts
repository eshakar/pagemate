import { getConnectionToken } from '@nestjs/mongoose';
import { type Connection, Types } from 'mongoose';
import type { BookDto } from '../src/books/book.dto';
import type { DashboardDto } from '../src/dashboard/dashboard.dto';
import type { EndedSessionDto, SessionDto } from '../src/sessions/session.dto';
import { startTestApp, type TestApp } from './test-app';

describe('Newspapers', () => {
  let t: TestApp;
  let asha: Awaited<ReturnType<TestApp['signUp']>>;
  let paper: BookDto;

  beforeAll(async () => {
    t = await startTestApp();
  });
  beforeEach(async () => {
    await t.wipe();
    asha = await t.signUp();
    await asha.patch('/users/me').send({ yearlyBookGoal: 12 }).expect(200);
    const res = await asha.post('/books/newspapers').send({ title: ' The Hindu ' }).expect(201);
    paper = res.body as BookDto;
  });
  afterAll(() => t.stop());

  /** Pretends the session started two minutes ago. */
  const startEarlier = async (bookId: string) => {
    const { id } = (await asha.post('/sessions/start').send({ bookId }).expect(201))
      .body as SessionDto;
    const sessions = t.app.get<Connection>(getConnectionToken()).collection('readingsessions');
    await sessions.updateOne(
      { _id: new Types.ObjectId(id) },
      { $set: { startedAt: new Date(Date.now() - 2 * 60_000) } },
    );
    return id;
  };

  it('is in the library as something being read', async () => {
    expect(paper).toMatchObject({
      kind: 'newspaper',
      title: 'The Hindu',
      author: '',
      totalPages: 0,
      status: 'reading',
    });
    const list = await asha.get('/books?status=reading').expect(200);
    expect(list.body).toEqual([paper]);
    await asha.post('/books/newspapers').send({ title: ' ' }).expect(400);
  });

  it('counts towards the streak, but not as a finished book or as today’s book', async () => {
    const id = await startEarlier(paper.id);
    const res = await asha
      .post(`/sessions/${id}/end`)
      .send({ activeSeconds: 90, notes: 'Elections' })
      .expect(200);
    expect(res.body as EndedSessionDto).toMatchObject({
      session: { durationMinutes: 1.5, endPage: null, notes: 'Elections' },
      book: { status: 'reading', currentPage: 0 },
      streak: { currentStreak: 1, readToday: true },
    });
    expect((await asha.get('/dashboard').expect(200)).body as DashboardDto).toMatchObject({
      todaysBook: null,
      goal: { finished: 0 },
    });
  });

  it('is not finished by a client that sends page 0', async () => {
    const id = await startEarlier(paper.id);
    const send = { endPage: 0, activeSeconds: 90 };
    const res = await asha.post(`/sessions/${id}/end`).send(send).expect(200);
    expect((res.body as EndedSessionDto).book.status).toBe('reading');
  });

  it('can be renamed and deleted, and nothing else', async () => {
    const path = `/books/${paper.id}`;
    const renamed = await asha.patch(path).send({ title: 'Mint' }).expect(200);
    expect(renamed.body).toMatchObject({ title: 'Mint', kind: 'newspaper' });
    for (const change of [{ status: 'finished' }, { totalPages: 5 }, { author: 'X' }]) {
      await asha.patch(path).send(change).expect(400);
    }
    await asha.patch(`${path}/progress`).send({ currentPage: 0 }).expect(400);
    await asha.delete(path).expect(204);
  });

  it('still needs the page for a book', async () => {
    const book = { title: 'Emma', author: 'Jane Austen', totalPages: 474, status: 'reading' };
    const { id: bookId } = (await asha.post('/books').send(book).expect(201)).body as BookDto;
    const id = await startEarlier(bookId);
    await asha.post(`/sessions/${id}/end`).send({ activeSeconds: 90 }).expect(400);
  });
});
