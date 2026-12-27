import { getConnectionToken } from '@nestjs/mongoose';
import { type Connection, Types } from 'mongoose';
import type { BookDto } from '../src/books/book.dto';
import type { DashboardDto } from '../src/dashboard/dashboard.dto';
import type { EndedSessionDto, SessionDto } from '../src/sessions/session.dto';
import { startTestApp, type TestApp } from './test-app';

const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;

describe('Reading sessions and dashboard', () => {
  let t: TestApp;
  let asha: Awaited<ReturnType<TestApp['signUp']>>;
  let sessions: ReturnType<Connection['collection']>;

  beforeAll(async () => {
    t = await startTestApp();
    sessions = t.app.get<Connection>(getConnectionToken()).collection('readingsessions');
  });
  beforeEach(async () => {
    await t.wipe();
    asha = await t.signUp();
  });
  afterAll(() => t?.stop());

  async function addBook(override: object = {}): Promise<BookDto> {
    const book = { title: 'Aranyak', author: 'Bibhutibhushan', totalPages: 250, status: 'reading' };
    const res = await asha
      .post('/books')
      .send({ ...book, ...override })
      .expect(201);
    return res.body as BookDto;
  }

  /** Starts a session and pretends that it began some minutes ago. */
  async function start(bookId: string, minutesAgo = 0): Promise<string> {
    const res = await asha.post('/sessions/start').send({ bookId }).expect(201);
    const { id } = res.body as SessionDto;
    await sessions.updateOne(
      { _id: new Types.ObjectId(id) },
      { $set: { startedAt: new Date(Date.now() - minutesAgo * MINUTE) } },
    );
    return id;
  }

  async function end(id: string, body: object): Promise<EndedSessionDto> {
    const res = await asha.post(`/sessions/${id}/end`).send(body).expect(200);
    return res.body as EndedSessionDto;
  }

  async function dashboard(): Promise<DashboardDto> {
    return (await asha.get('/dashboard').expect(200)).body as DashboardDto;
  }

  it('need a login', async () => {
    await t.browser().get('/dashboard').expect(401);
    await t.browser().post('/sessions/start').send({}).expect(401);
  });

  it('runs the whole loop: read, log, streak', async () => {
    await asha.patch('/users/me').send({ yearlyBookGoal: 12 }).expect(200);
    const book = await addBook();
    expect(await dashboard()).toMatchObject({
      todaysBook: { id: book.id, currentPage: 0 },
      streak: { currentStreak: 0, readToday: false },
      goal: { target: 12, finished: 0, status: 'on-track' },
    });

    const id = await start(book.id, 12);
    const ended = await end(id, { endPage: 20, activeSeconds: 600, notes: ' The forest. ' });

    expect(ended).toMatchObject({
      session: { startPage: 0, endPage: 20, durationMinutes: 10, notes: 'The forest.' },
      book: { currentPage: 20, status: 'reading' },
      streak: { currentStreak: 1, longestStreak: 1, readToday: true },
    });
    expect(await dashboard()).toMatchObject({
      todaysBook: { currentPage: 20 },
      streak: { currentStreak: 1, readToday: true },
    });
  });

  it('finishes the book on the last page and counts it towards the goal', async () => {
    await asha.patch('/users/me').send({ yearlyBookGoal: 1 }).expect(200);
    const { id: bookId } = await addBook();
    const ended = await end(await start(bookId, 5), { endPage: 250, activeSeconds: 120 });

    expect(ended.book.status).toBe('finished');
    expect(await dashboard()).toMatchObject({
      todaysBook: null,
      goal: { finished: 1, status: 'done' },
    });
    await asha.post('/sessions/start').send({ bookId }).expect(409);
  });

  it('does not count books finished in another year', async () => {
    await asha.patch('/users/me').send({ yearlyBookGoal: 5 }).expect(200);
    const { id } = await addBook({ status: 'finished' });
    const books = t.app.get<Connection>(getConnectionToken()).collection('books');
    const lastYear = new Date(Date.now() - 366 * DAY);
    await books.updateOne({ _id: new Types.ObjectId(id) }, { $set: { finishedAt: lastYear } });

    expect((await dashboard()).goal?.finished).toBe(0);
  });

  it('caps the reading time at the time since the start', async () => {
    const { id: bookId } = await addBook();
    const ended = await end(await start(bookId, 2), { endPage: 5, activeSeconds: 99_999 });
    expect(ended.session.durationMinutes).toBeCloseTo(2, 1);
  });

  it('counts a day only from one minute of reading in total', async () => {
    const { id: bookId } = await addBook();
    const first = await end(await start(bookId, 5), { endPage: 1, activeSeconds: 40 });
    expect(first.streak.currentStreak).toBe(0);
    const second = await end(await start(bookId, 5), { endPage: 2, activeSeconds: 30 });
    expect(second.streak.currentStreak).toBe(1);
  });

  it('ignores a second end request for the same session', async () => {
    const { id: bookId } = await addBook();
    const id = await start(bookId, 12);
    const first = await end(id, { endPage: 20, activeSeconds: 600 });
    const second = await end(id, { endPage: 99, activeSeconds: 600 });
    expect(second).toEqual(first);
  });

  it('builds the streak from past days in the timezone of the user', async () => {
    const { id: bookId } = await addBook();
    const id = await start(bookId);
    await end(id, { endPage: 1, activeSeconds: 0 });
    const ended = await sessions.findOne({ _id: new Types.ObjectId(id) });
    const addPast = (startedAt: Date) =>
      sessions.insertOne({
        ...ended,
        _id: new Types.ObjectId(),
        startedAt,
        endedAt: startedAt,
        durationMinutes: 10,
      });

    // 20:00 UTC yesterday and 02:00 UTC the same day: one day in UTC, two in India.
    const yesterday = new Date(Date.now() - DAY).toISOString().slice(0, 10);
    await addPast(new Date(`${yesterday}T02:00:00Z`));
    await addPast(new Date(`${yesterday}T20:00:00Z`));

    expect((await dashboard()).streak.longestStreak).toBe(1);
    await asha.patch('/users/me').send({ timezone: 'Asia/Kolkata' }).expect(200);
    expect((await dashboard()).streak.longestStreak).toBe(2);
  });

  it('starting a wishlist book moves it to reading', async () => {
    const { id } = await addBook({ status: 'wishlist' });
    expect((await dashboard()).todaysBook?.id).toBe(id);
    await start(id);
    const book = await asha.get(`/books/${id}`).expect(200);
    expect(book.body).toMatchObject({ status: 'reading' });
  });

  it.each([
    ['a page past the end', { endPage: 251, activeSeconds: 60 }],
    ['no page', { activeSeconds: 60 }],
    ['negative time', { endPage: 5, activeSeconds: -1 }],
    ['a very long note', { endPage: 5, activeSeconds: 60, notes: 'x'.repeat(2001) }],
  ])('rejects %s and keeps the session open', async (_name, body) => {
    const { id: bookId } = await addBook();
    const id = await start(bookId, 2);
    await asha.post(`/sessions/${id}/end`).send(body).expect(400);
    await end(id, { endPage: 5, activeSeconds: 60 });
  });

  it("does not touch another user's books or sessions", async () => {
    const { id: bookId } = await addBook();
    const id = await start(bookId);
    const ravi = await t.signUp({ email: 'ravi@example.com' });
    await ravi.post('/sessions/start').send({ bookId }).expect(404);
    await ravi.post(`/sessions/${id}/end`).send({ endPage: 1, activeSeconds: 1 }).expect(404);
  });

  it('lets MongoDB clean up only sessions that were never finished', async () => {
    const ttl = (await sessions.indexes()).find((index) => index.expireAfterSeconds);
    expect(ttl).toMatchObject({
      expireAfterSeconds: 86_400,
      partialFilterExpression: { endedAt: null },
    });
  });
});
