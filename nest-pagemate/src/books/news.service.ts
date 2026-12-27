import { Injectable, Logger, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { load } from 'cheerio';
import { fetchWithRetry } from '../common/fetch-with-retry';
import { NEWS_FEEDS, type NewsFeed } from './news-feeds';
import type { ArticleDto, NewsDto } from './reading.dto';

const TIMEOUT_MS = 10_000;
const CACHE_MS = 10 * 60_000;
const ARTICLE_LIMIT = 30;
const SUMMARY_LENGTH = 300;

@Injectable()
export class NewsService {
  private readonly logger = new Logger(NewsService.name);
  /** Shared by all readers, so a paper gets few requests. Never more entries than feeds. */
  private readonly cache = new Map<string, { news: NewsDto; until: number }>();

  async read(newspaper: string): Promise<NewsDto> {
    const name = newspaper.toLowerCase();
    const feed = NEWS_FEEDS.find((item) => item.name.toLowerCase() === name);
    if (!feed) throw new NotFoundException(`${newspaper} can’t be read here`);

    const cached = this.cache.get(feed.url);
    if (cached && cached.until > Date.now()) return cached.news;

    try {
      const response = await fetchWithRetry(
        feed.url,
        { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; PageMate)' } },
        TIMEOUT_MS,
      );
      if (!response.ok) throw new Error(`answered ${response.status}`);
      const news = parseFeed(await response.text(), feed);
      if (news.articles.length === 0) throw new Error('no articles');
      this.cache.set(feed.url, { news, until: Date.now() + CACHE_MS });
      return news;
    } catch (error) {
      this.logger.warn(`${feed.name} failed: ${String(error)}`);
      // Old news is better than none.
      if (cached) return cached.news;
      throw new ServiceUnavailableException(`${feed.name} is not available right now`);
    }
  }
}

/** Reads RSS 2.0 and RSS 1.0. Everything becomes plain text, so no markup reaches the reader. */
export function parseFeed(xml: string, { language, licence }: NewsFeed): NewsDto {
  const $ = load(xml, { xml: true });
  const articles = $('item')
    .toArray()
    .slice(0, ARTICLE_LIMIT)
    .map((item): ArticleDto => {
      const field = (name: string) => $(item).children(name).first().text().trim();
      const summary = toText(field('description'));
      const publishedAt = new Date(field('pubDate') || field('dc\\:date'));
      return {
        title: toText(field('title')),
        url: field('link'),
        author: field('dc\\:creator') || null,
        summary: summary.length > SUMMARY_LENGTH ? `${summary.slice(0, SUMMARY_LENGTH)}…` : summary,
        publishedAt: Number.isNaN(publishedAt.getTime()) ? null : publishedAt,
        paragraphs: licence ? toParagraphs(field('content\\:encoded')) : [],
      };
    })
    .filter(({ title, url }) => title && /^https?:\/\//.test(url));
  return { language, licence: licence ?? null, articles };
}

const toText = (html: string) => load(html).text().replace(/\s+/g, ' ').trim();

function toParagraphs(html: string): string[] {
  const $ = load(html);
  return $('p, h2, h3, li')
    .toArray()
    .filter((element) => $(element).find('p, li').length === 0)
    .map((element) => $(element).text().replace(/\s+/g, ' ').trim())
    .filter(Boolean);
}
