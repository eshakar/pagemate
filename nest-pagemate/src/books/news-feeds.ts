export type NewsFeed = {
  name: string;
  /** BCP 47 code. */
  language: string;
  url: string;
  /** Only for papers whose licence allows showing whole articles. */
  licence?: string;
};

const GLOBAL_VOICES_LICENCE = 'CC BY 3.0';

/** Public RSS feeds. Papers without one that works are not listed. */
export const NEWS_FEEDS: NewsFeed[] = [
  {
    name: 'The Hindu',
    language: 'en',
    url: 'https://www.thehindu.com/news/national/feeder/default.rss',
  },
  {
    name: 'The Times of India',
    language: 'en',
    url: 'https://timesofindia.indiatimes.com/rssfeedstopstories.cms',
  },
  { name: 'The Indian Express', language: 'en', url: 'https://indianexpress.com/feed/' },
  {
    name: 'Hindustan Times',
    language: 'en',
    url: 'https://www.hindustantimes.com/feeds/rss/india-news/rssfeed.xml',
  },
  { name: 'Mint', language: 'en', url: 'https://www.livemint.com/rss/news' },
  {
    name: 'The Economic Times',
    language: 'en',
    url: 'https://economictimes.indiatimes.com/rssfeedsdefault.cms',
  },
  {
    name: 'Dainik Bhaskar',
    language: 'hi',
    url: 'https://www.bhaskar.com/rss-v1--category-1061.xml',
  },
  {
    name: 'Amar Ujala',
    language: 'hi',
    url: 'https://www.amarujala.com/rss/breaking-news.xml',
  },
  { name: 'Sangbad Pratidin', language: 'bn', url: 'https://www.sangbadpratidin.in/feed/' },
  { name: 'Prothom Alo', language: 'bn', url: 'https://www.prothomalo.com/feed' },
  { name: 'Mathrubhumi', language: 'ml', url: 'https://www.mathrubhumi.com/rss' },
  { name: 'Prajavani', language: 'kn', url: 'https://www.prajavani.net/feed' },
  { name: 'BBC Hindi', language: 'hi', url: 'https://feeds.bbci.co.uk/hindi/rss.xml' },
  { name: 'BBC Bangla', language: 'bn', url: 'https://feeds.bbci.co.uk/bengali/rss.xml' },
  { name: 'BBC Tamil', language: 'ta', url: 'https://feeds.bbci.co.uk/tamil/rss.xml' },
  { name: 'BBC Telugu', language: 'te', url: 'https://feeds.bbci.co.uk/telugu/rss.xml' },
  { name: 'BBC Marathi', language: 'mr', url: 'https://feeds.bbci.co.uk/marathi/rss.xml' },
  { name: 'BBC Gujarati', language: 'gu', url: 'https://feeds.bbci.co.uk/gujarati/rss.xml' },
  { name: 'BBC Punjabi', language: 'pa', url: 'https://feeds.bbci.co.uk/punjabi/rss.xml' },
  { name: 'BBC Urdu', language: 'ur', url: 'https://feeds.bbci.co.uk/urdu/rss.xml' },
  { name: 'BBC Nepali', language: 'ne', url: 'https://feeds.bbci.co.uk/nepali/rss.xml' },
  {
    name: 'BBC Chinese',
    language: 'zh',
    url: 'https://feeds.bbci.co.uk/zhongwen/simp/rss.xml',
  },
  { name: 'The Hankyoreh', language: 'ko', url: 'https://www.hani.co.kr/rss/' },
  {
    name: 'The Asahi Shimbun',
    language: 'ja',
    url: 'https://www.asahi.com/rss/asahi/newsheadlines.rdf',
  },
  { name: 'Le Monde', language: 'fr', url: 'https://www.lemonde.fr/rss/une.xml' },
  {
    name: 'El País',
    language: 'es',
    url: 'https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/portada',
  },
  {
    name: 'Global Voices',
    language: 'en',
    url: 'https://globalvoices.org/feed/',
    licence: GLOBAL_VOICES_LICENCE,
  },
  {
    name: 'Global Voices Bangla',
    language: 'bn',
    url: 'https://bn.globalvoices.org/feed/',
    licence: GLOBAL_VOICES_LICENCE,
  },
  {
    name: 'Global Voices French',
    language: 'fr',
    url: 'https://fr.globalvoices.org/feed/',
    licence: GLOBAL_VOICES_LICENCE,
  },
  {
    name: 'Global Voices Spanish',
    language: 'es',
    url: 'https://es.globalvoices.org/feed/',
    licence: GLOBAL_VOICES_LICENCE,
  },
  {
    name: 'Global Voices Japanese',
    language: 'ja',
    url: 'https://jp.globalvoices.org/feed/',
    licence: GLOBAL_VOICES_LICENCE,
  },
];
