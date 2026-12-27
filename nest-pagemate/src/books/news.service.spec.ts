import { Logger } from '@nestjs/common';
import { NewsService, parseFeed } from './news.service';

const feed = { name: 'X', language: 'bn', url: 'https://x.test/rss' };

const rss = (items: string) => `<?xml version="1.0"?>
  <rss xmlns:content="c" xmlns:dc="d"><channel><title>Paper</title>${items}</channel></rss>`;

const item = `<item>
  <title><![CDATA[Rain &#8216;today&#8217;]]></title>
  <link>https://x.test/rain</link>
  <dc:creator>Mina</dc:creator>
  <pubDate>Sun, 27 Dec 2026 11:32:59 +0530</pubDate>
  <description>&lt;p&gt;Heavy &lt;b&gt;rain&lt;/b&gt;&lt;/p&gt;</description>
  <content:encoded><![CDATA[<p>One.</p><script>alert(1)</script><blockquote><p>Two.</p></blockquote>]]></content:encoded>
</item>`;

describe('parseFeed', () => {
  it('turns an item into plain text', () => {
    expect(parseFeed(rss(item), feed).articles).toEqual([
      {
        title: 'Rain ‘today’',
        url: 'https://x.test/rain',
        author: 'Mina',
        summary: 'Heavy rain',
        publishedAt: new Date('2026-12-27T06:02:59Z'),
        paragraphs: [],
      },
    ]);
  });

  it('gives whole articles only when the licence allows it', () => {
    const { articles } = parseFeed(rss(item), { ...feed, licence: 'CC BY 3.0' });
    expect(articles[0].paragraphs).toEqual(['One.', 'Two.']);
  });

  it('reads RSS 1.0, and skips links that are not web addresses', () => {
    const xml = `<rdf:RDF xmlns:rdf="r" xmlns:dc="d">
      <item><title>A</title><link>https://x.test/a</link><dc:date>2026-12-27T12:42:07+09:00</dc:date></item>
      <item><title>B</title><link>javascript:alert(1)</link></item></rdf:RDF>`;
    const { articles } = parseFeed(xml, feed);
    expect(articles).toHaveLength(1);
    expect(articles[0].publishedAt).toEqual(new Date('2026-12-27T03:42:07Z'));
  });
});

describe('NewsService', () => {
  const fetchMock = jest.spyOn(globalThis, 'fetch');
  beforeEach(() => {
    fetchMock.mockReset();
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
  });
  afterAll(() => jest.restoreAllMocks());

  it('asks a paper once in ten minutes, and then keeps old news when the paper is down', async () => {
    const service = new NewsService();
    fetchMock.mockResolvedValueOnce(new Response(rss(item)));
    const news = await service.read('the hindu');
    expect(await service.read('The Hindu')).toBe(news);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const later = Date.now() + 11 * 60_000;
    const clock = jest.spyOn(Date, 'now').mockReturnValue(later);
    fetchMock.mockResolvedValueOnce(new Response('', { status: 403 }));
    expect(await service.read('The Hindu')).toBe(news);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    clock.mockRestore();
  });

  it('says so when a paper has no feed or cannot be reached', async () => {
    await expect(new NewsService().read('Village News')).rejects.toThrow('can’t be read here');
    fetchMock.mockResolvedValueOnce(new Response('', { status: 403 }));
    await expect(new NewsService().read('The Hindu')).rejects.toThrow('not available');
  });
});
