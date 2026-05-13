import { AppError } from "../../core/errors/appError";
import type { NewsArticle } from "../../features/news/domain/newsArticle";

interface FetchNewsInput {
  clientId: string;
  clientSecret: string;
  query: string;
  display?: number;
  start?: number;
  sort?: "sim" | "date";
}

interface NaverNewsItem {
  title: string;
  description: string;
  originallink: string;
  pubDate: string;
}

interface NaverNewsResponse {
  items: NaverNewsItem[];
}

function stripHtmlTags(value: string): string {
  return value.replace(/<[^>]*>/g, "").trim();
}

export async function fetchNaverNews(input: FetchNewsInput): Promise<NewsArticle[]> {
  const url = new URL("https://openapi.naver.com/v1/search/news.json");
  url.searchParams.set("query", input.query);
  url.searchParams.set("display", String(input.display ?? 10));
  url.searchParams.set("start", String(input.start ?? 1));
  url.searchParams.set("sort", input.sort ?? "date");

  const response = await fetch(url, {
    headers: {
      "X-Naver-Client-Id": input.clientId,
      "X-Naver-Client-Secret": input.clientSecret,
    },
  });

  if (!response.ok) {
    throw new AppError("Failed to fetch news from Naver API.", "NAVER_NEWS_FETCH_FAILED", 502);
  }

  const json = (await response.json()) as NaverNewsResponse;

  return json.items.map((item) => ({
    title: stripHtmlTags(item.title),
    description: stripHtmlTags(item.description),
    url: normalizeArticleUrl(item.originallink),
    source: "naver_news",
    publishedAt: new Date(item.pubDate).toISOString(),
  }));
}

function normalizeArticleUrl(url: string): string {
  try {
    const parsed = new URL(url);
    if (parsed.protocol === "http:") {
      parsed.protocol = "https:";
    }

    return parsed.toString();
  } catch {
    return url;
  }
}
