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

  return data;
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

