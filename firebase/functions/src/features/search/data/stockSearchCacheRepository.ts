import { Timestamp } from "firebase-admin/firestore";

import { db } from "../../../shared/firestore/admin";
import { SearchStocksResult, StockSearchItem } from "../domain/stockSearchItem";

const COLLECTION = "stock_search_cache";
const TTL_MINUTES = 10;

interface CachedSearchDocument {
  query: string;
  normalizedQuery: string;
  items: StockSearchItem[];
  fetchedAt: Timestamp;
  expiresAt: Timestamp;
}

export function normalizeSearchQuery(query: string): string {
  return query.trim().replaceAll(/\s+/g, " ").toLowerCase();
}

export async function getCachedSearchResult(
  normalizedQuery: string,
): Promise<SearchStocksResult | null> {
  const snapshot = await db.collection(COLLECTION).doc(normalizedQuery).get();
  if (!snapshot.exists) {
    return null;
  }

  const data = snapshot.data() as CachedSearchDocument | undefined;
  if (!data) {
    return null;
  }

  if (data.expiresAt.toMillis() <= Date.now()) {
    return null;
  }

  if (!Array.isArray(data.items) || data.items.length === 0) {
    return null;
  }

  return {
    query: data.query,
    items: data.items,
    cacheHit: true,
  };
}

export async function saveSearchResult(
  query: string,
  normalizedQuery: string,
  items: StockSearchItem[],
): Promise<SearchStocksResult> {
  if (items.length === 0) {
    return {
      query,
      items,
      cacheHit: false,
    };
  }

  const fetchedAt = Timestamp.now();
  const expiresAt = Timestamp.fromMillis(
    fetchedAt.toMillis() + TTL_MINUTES * 60 * 1000,
  );

  await db.collection(COLLECTION).doc(normalizedQuery).set({
    query,
    normalizedQuery,
    items,
    fetchedAt,
    expiresAt,
  });

  return {
    query,
    items,
    cacheHit: false,
  };
}
