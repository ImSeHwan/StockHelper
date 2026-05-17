import { Timestamp } from "firebase-admin/firestore";

import { NEWS_CACHE_TTL_MINUTES } from "../../../config/env";
import { addMinutes, isExpired } from "../../../core/utils/date";
import { db } from "../../../shared/firestore/admin";
import type { CachedNewsPayload } from "../domain/newsArticle";

const COLLECTION = "news_cache";

export async function getCachedNews(
  market: string,
  stockSymbol: string,
): Promise<CachedNewsPayload | null> {
  const snapshot = await db.collection(COLLECTION).doc(`${market}_${stockSymbol}`).get();
  if (!snapshot.exists) {
    return null;
  }

  const data = snapshot.data() as CachedNewsPayload | undefined;
  if (!data) {
    return null;
  }

  if (isExpired(new Date(data.expiresAt))) {
    return null;
  }

  return normalizeCachedNewsPayload(data, market, stockSymbol);
}

export async function saveCachedNews(payload: CachedNewsPayload): Promise<void> {
  await db.collection(COLLECTION).doc(`${payload.market}_${payload.stockSymbol}`).set(
    {
      ...payload,
      cachedAt: Timestamp.now().toDate().toISOString(),
    },
    { merge: true },
  );
}

export function buildCachedNewsPayload(input: {
  stockSymbol: string;
  stockName: string;
  market: string;
  query: string;
  articles: CachedNewsPayload["articles"];
  source: string;
  now?: Date;
}): CachedNewsPayload {
  const now = input.now ?? new Date();

  return {
    stockSymbol: input.stockSymbol,
    stockName: input.stockName,
    market: input.market,
    query: input.query,
    articles: input.articles,
    fetchedAt: now.toISOString(),
    expiresAt: addMinutes(now, NEWS_CACHE_TTL_MINUTES).toISOString(),
    source: input.source,
  };
}

export function normalizeCachedNewsPayload(
  value: unknown,
  marketFallback: string,
  stockSymbolFallback: string,
): CachedNewsPayload {
  const data = (value ?? {}) as Partial<CachedNewsPayload>;

  return {
    stockSymbol:
      typeof data.stockSymbol === "string" && data.stockSymbol.trim().length > 0
        ? data.stockSymbol.trim()
        : stockSymbolFallback,
    stockName:
      typeof data.stockName === "string" && data.stockName.trim().length > 0
        ? data.stockName.trim()
        : stockSymbolFallback,
    market:
      typeof data.market === "string" && data.market.trim().length > 0
        ? data.market.trim()
        : marketFallback,
    query:
      typeof data.query === "string" && data.query.trim().length > 0
        ? data.query.trim()
        : "",
    articles: Array.isArray(data.articles) ? data.articles : [],
    fetchedAt:
      typeof data.fetchedAt === "string" && data.fetchedAt.trim().length > 0
        ? data.fetchedAt
        : new Date().toISOString(),
    expiresAt:
      typeof data.expiresAt === "string" && data.expiresAt.trim().length > 0
        ? data.expiresAt
        : new Date().toISOString(),
    source:
      typeof data.source === "string" && data.source.trim().length > 0
        ? data.source
        : "unknown",
  };
}
