export interface NewsArticle {
  title: string;
  description: string;
  url: string;
  source: string;
  publishedAt: string;
}

export interface CachedNewsPayload {
  stockSymbol: string;
  stockName: string;
  market: string;
  query: string;
  articles: NewsArticle[];
  fetchedAt: string;
  expiresAt: string;
  source: string;
}

