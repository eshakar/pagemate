'use client';

import { ExternalLink } from 'lucide-react';
import { Loading } from '@/components/loading';
import { Button, buttonVariants } from '@/components/ui/button';
import { ApiError } from '@/lib/api-client';
import { sitesOf } from '@/lib/newspaper-sites';
import { type Article, useNews } from '@/lib/reading';

const DATE_FORMAT = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short' });

export function Articles({ bookId, newspaper }: { bookId: string; newspaper: string }) {
  const { data: news, error, refetch } = useNews(bookId);

  if (error instanceof ApiError && error.status === 404) {
    const sites = sitesOf(newspaper);
    if (sites.length > 0) {
      return (
        <div className="space-y-4 p-4">
          <p>
            {newspaper} can only be read on its own site. It opens in a new tab, and a running timer
            keeps counting. Come back here to finish.
          </p>
          <div className="flex flex-wrap gap-2">
            {sites.map(({ label, url }) => (
              <a
                key={url}
                href={url}
                target="_blank"
                rel="noreferrer"
                className={buttonVariants({ variant: 'outline' })}
              >
                {label} <ExternalLink aria-hidden />
              </a>
            ))}
          </div>
        </div>
      );
    }
    return (
      <div className="space-y-2 p-4">
        <p className="font-medium">{error.message}</p>
        <p className="text-muted-foreground">
          It has no news feed that we can use. Read your own copy and use the timer.
        </p>
      </div>
    );
  }
  if (error) {
    return (
      <div role="alert" className="space-y-3 p-4">
        <p>{error.message}</p>
        <Button variant="outline" onClick={() => refetch()}>
          Try again
        </Button>
      </div>
    );
  }
  if (!news) return <Loading />;

  return (
    <div className="flex-1 overflow-y-auto">
      <ul className="mx-auto max-w-2xl divide-y px-4">
        {news.articles.map((article) => (
          <li key={article.url} className="space-y-2 py-5">
            <ArticleItem article={article} language={news.language} licence={news.licence} />
          </li>
        ))}
      </ul>
    </div>
  );
}

type ArticleItemProps = { article: Article; language: string; licence: string | null };

function ArticleItem({ article, language, licence }: ArticleItemProps) {
  const { title, url, author, summary, publishedAt, paragraphs } = article;
  return (
    <>
      <h2 lang={language} dir="auto" className="text-lg font-semibold wrap-anywhere">
        {title}
      </h2>
      {publishedAt && (
        <p className="text-sm text-muted-foreground">{DATE_FORMAT.format(new Date(publishedAt))}</p>
      )}
      {paragraphs.length > 0 ? (
        <details>
          <summary className="cursor-pointer rounded-md py-1 font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
            Read the article
          </summary>
          <div lang={language} dir="auto" className="space-y-4 py-3 leading-relaxed wrap-anywhere">
            {paragraphs.map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </div>
          <p className="text-sm text-muted-foreground">
            {author && `By ${author}. `}Shown as plain text under {licence}.
          </p>
        </details>
      ) : (
        summary && (
          <p lang={language} dir="auto" className="wrap-anywhere">
            {summary}
          </p>
        )
      )}
      <a
        href={url}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-1 rounded-md py-1 text-sm font-medium underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        Read on {new URL(url).hostname.replace(/^www\./, '')}
        <ExternalLink aria-hidden className="size-3.5" />
      </a>
    </>
  );
}
