import type { BookDto } from '../src/books/book.dto';
import { startTestApp, type TestApp } from './test-app';

describe('Reading in the app', () => {
  let t: TestApp;
  let asha: Awaited<ReturnType<TestApp['signUp']>>;
  let bookId: string;
  let paperId: string;

  beforeAll(async () => {
    t = await startTestApp();
    await t.wipe();
    asha = await t.signUp();
    const book = { title: 'Emma', author: 'Jane Austen', totalPages: 474, status: 'reading' };
    bookId = ((await asha.post('/books').send(book).expect(201)).body as BookDto).id;
    const paper = await asha.post('/books/newspapers').send({ title: 'The Hindu' }).expect(201);
    paperId = (paper.body as BookDto).id;
  });
  afterEach(() => jest.restoreAllMocks());
  afterAll(() => t?.stop());

  it('lists the newspapers that can be read', async () => {
    const res = await asha.get('/books/newspapers').expect(200);
    expect(res.body).toContain('The Hindu');
  });

  it('finds editions of a book and articles of a newspaper', async () => {
    const fetchMock = jest.spyOn(globalThis, 'fetch');
    const docs = [{ identifier: 'emma1', title: 'Emma', language: 'eng', year: 1896 }];
    fetchMock.mockResolvedValueOnce(Response.json({ response: { docs } }));
    const editions = await asha.get(`/books/${bookId}/editions`).expect(200);
    expect(editions.body).toMatchObject([{ id: 'emma1', year: 1896 }]);

    const xml = '<rss><item><title>Rain</title><link>https://x.test/1</link></item></rss>';
    fetchMock.mockResolvedValueOnce(new Response(xml));
    const news = await asha.get(`/books/${paperId}/articles`).expect(200);
    expect(news.body).toMatchObject({ language: 'en', articles: [{ title: 'Rain' }] });
  });

  it('falls back to a preview when there is no free scan', async () => {
    const preview_url = 'https://books.google.com/books?id=g1';
    const viewable = { a: { preview: 'partial', embeddable: true, preview_url } };
    jest
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(Response.json({ response: { docs: [] } }))
      .mockResolvedValueOnce(Response.json({ docs: [{ title: 'EMMA: a novel', isbn: ['123'] }] }))
      .mockResolvedValueOnce(new Response(`x(${JSON.stringify(viewable)});`));
    const res = await asha.get(`/books/${bookId}/editions`).expect(200);
    expect(res.body).toMatchObject([{ id: 'g1', isPreview: true }]);
  });

  it('keeps books and newspapers apart, and private', async () => {
    await asha.get(`/books/${paperId}/editions`).expect(400);
    await asha.get(`/books/${bookId}/articles`).expect(400);
    const ravi = await t.signUp({ email: 'ravi@example.com' });
    await ravi.get(`/books/${bookId}/editions`).expect(404);
    await ravi.get(`/books/${paperId}/articles`).expect(404);
    await t.browser().get('/books/newspapers').expect(401);
  });
});
