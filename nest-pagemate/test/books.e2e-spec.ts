import type { BookDto } from '../src/books/book.dto';
import { startTestApp, type TestApp } from './test-app';

const book = { title: 'Pather Panchali', author: 'Bibhutibhushan', totalPages: 328 };

describe('Books', () => {
  let t: TestApp;
  let asha: Awaited<ReturnType<TestApp['signUp']>>;

  beforeAll(async () => {
    t = await startTestApp();
  });
  beforeEach(async () => {
    await t.wipe();
    asha = await t.signUp();
  });
  afterEach(() => jest.restoreAllMocks());
  afterAll(() => t?.stop());

  async function add(override: object = {}): Promise<BookDto> {
    const res = await asha
      .post('/books')
      .send({ ...book, status: 'reading', ...override })
      .expect(201);
    return res.body as BookDto;
  }

  it('need a login', async () => {
    const guest = t.browser();
    await guest.get('/books').expect(401);
    await guest.post('/books').send(book).expect(401);
    await guest.get('/books/search?q=panchali').expect(401);
  });

  it('adds, reads, lists by status, edits and deletes a book', async () => {
    const wished = await add({ status: 'wishlist' });
    const reading = await add({ title: 'Aparajito' });
    expect(wished).toMatchObject({ ...book, currentPage: 0, startedAt: null, coverUrl: null });
    expect(reading.startedAt).toEqual(expect.any(String));

    const all = await asha.get('/books').expect(200);
    expect((all.body as BookDto[]).map((b) => b.id)).toEqual([reading.id, wished.id]);
    const wishlist = await asha.get('/books?status=wishlist').expect(200);
    expect(wishlist.body).toEqual([wished]);

    await asha.patch(`/books/${wished.id}`).send({ title: ' New title ' }).expect(200);
    const edited = await asha.get(`/books/${wished.id}`).expect(200);
    expect(edited.body).toEqual({ ...wished, title: 'New title' });

    await asha.delete(`/books/${wished.id}`).expect(204);
    await asha.get(`/books/${wished.id}`).expect(404);
  });

  it('tracks progress and finishes the book on the last page', async () => {
    const { id } = await add({ status: 'wishlist' });

    const started = await asha.patch(`/books/${id}/progress`).send({ currentPage: 42 }).expect(200);
    expect(started.body).toMatchObject({ status: 'reading', currentPage: 42, finishedAt: null });

    const done = await asha.patch(`/books/${id}/progress`).send({ currentPage: 328 }).expect(200);
    expect(done.body).toMatchObject({ status: 'finished', currentPage: 328 });
    expect((done.body as BookDto).finishedAt).toEqual(expect.any(String));
  });

  it('marks a book finished', async () => {
    const { id } = await add();
    const res = await asha.patch(`/books/${id}`).send({ status: 'finished' }).expect(200);
    expect(res.body).toMatchObject({ status: 'finished', currentPage: 328 });
  });

  it.each([[329], [-1], [1.5], ['12'], [null]])('rejects page %p', async (currentPage) => {
    const { id } = await add();
    await asha.patch(`/books/${id}/progress`).send({ currentPage }).expect(400);
  });

  it('does not let the page count drop to or below the current page', async () => {
    const { id } = await add();
    await asha.patch(`/books/${id}/progress`).send({ currentPage: 100 }).expect(200);
    await asha.patch(`/books/${id}`).send({ totalPages: 100 }).expect(400);
    await asha.patch(`/books/${id}`).send({ totalPages: 101 }).expect(200);
  });

  it.each([
    ['a blank title', { title: ' ' }],
    ['no pages', { totalPages: 0 }],
    ['an unknown status', { status: 'lost' }],
    ['a script as cover', { coverUrl: 'javascript:alert(1)' }],
    ['a cover without https', { coverUrl: 'http://example.com/a.jpg' }],
    ['someone else as owner', { userId: '65f000000000000000000000' }],
  ])('rejects %s', async (_name, override) => {
    await asha
      .post('/books')
      .send({ ...book, status: 'reading', ...override })
      .expect(400);
  });

  it('rejects null when editing', async () => {
    const { id } = await add();
    await asha.patch(`/books/${id}`).send({ title: null }).expect(400);
    await asha.patch(`/books/${id}`).send({ status: null }).expect(400);
  });

  it("hides one user's books from another", async () => {
    const { id } = await add();
    const ravi = await t.signUp({ email: 'ravi@example.com' });

    expect((await ravi.get('/books').expect(200)).body).toEqual([]);
    await ravi.get(`/books/${id}`).expect(404);
    await ravi.patch(`/books/${id}`).send({ title: 'Mine' }).expect(404);
    await ravi.patch(`/books/${id}/progress`).send({ currentPage: 1 }).expect(404);
    await ravi.delete(`/books/${id}`).expect(404);
    await asha.get(`/books/${id}`).expect(200);
  });

  it('answers 400 for an id that is not an id', () => asha.get('/books/abc').expect(400));

  describe('search', () => {
    const mockFetch = (response: () => Promise<Response>) =>
      jest.spyOn(globalThis, 'fetch').mockImplementation(response);

    it('maps Open Library results, including incomplete ones', async () => {
      const fetchMock = mockFetch(() =>
        Promise.resolve(
          Response.json({
            docs: [
              {
                key: '/works/OL1W',
                title: 'Pather Panchali',
                author_name: ['A', 'B'],
                cover_i: 7,
                number_of_pages_median: 328,
              },
              { key: '/works/OL2W', title: 'Unknown' },
            ],
          }),
        ),
      );

      const res = await asha.get('/books/search').query({ q: ' panchali & co ' }).expect(200);

      expect(res.body).toEqual([
        {
          key: '/works/OL1W',
          title: 'Pather Panchali',
          author: 'A, B',
          coverUrl: 'https://covers.openlibrary.org/b/id/7-M.jpg',
          totalPages: 328,
        },
        {
          key: '/works/OL2W',
          title: 'Unknown',
          author: null,
          coverUrl: null,
          totalPages: null,
        },
      ]);
      expect(fetchMock.mock.calls[0][0]).toContain('q=panchali+%26+co&');
    });

    it('rejects a query under 3 characters without calling Open Library', async () => {
      const fetchMock = mockFetch(() => Promise.reject(new Error('should not be called')));
      await asha.get('/books/search?q=ab').expect(400);
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it.each([
      ['is down', () => Promise.resolve(new Response('oops', { status: 500 }))],
      ['cannot be reached', () => Promise.reject(new Error('network'))],
    ])('answers 503 when Open Library %s', async (_name, response) => {
      mockFetch(response);
      await asha.get('/books/search?q=panchali').expect(503);
    });
  });
});
