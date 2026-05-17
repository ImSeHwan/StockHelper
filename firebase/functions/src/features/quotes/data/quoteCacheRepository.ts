import type { QuotePriceResult } from "../../../clients/kis/kisClient";
import { db } from "../../../shared/firestore/admin";
import { quoteCacheDoc } from "../../../shared/firestore/collections";

export interface QuoteCacheItem {
  stockSymbol: string;
  currentPrice: number;
  currentPriceAsOf: string;
  currentDayHighPrice: number | null;
  currentDayLowPrice: number | null;
  per: number | null;
  pbr: number | null;
  marketCap: number | null;
  volume: number | null;
  updatedAt: string;
}

export async function listQuoteCacheBySymbols(
  stockSymbols: string[],
): Promise<Map<string, QuoteCacheItem>> {
  const uniqueSymbols = Array.from(
    new Set(
      stockSymbols
        .map((stockSymbol) => stockSymbol.trim())
        .filter((stockSymbol) => stockSymbol.length > 0),
    ),
  );

  if (uniqueSymbols.length === 0) {
    return new Map();
  }

  const snapshots = await db.getAll(
    ...uniqueSymbols.map((stockSymbol) => quoteCacheDoc(stockSymbol)),
  );

  const entries = snapshots
    .filter((snapshot) => snapshot.exists)
    .map((snapshot) => {
      return [snapshot.id, normalizeQuoteCacheItem(snapshot.data(), snapshot.id)] as const;
    });

  return new Map(entries);
}

export function normalizeQuoteCacheItem(
  value: unknown,
  stockSymbolFallback: string,
): QuoteCacheItem {
  const data = (value ?? {}) as Partial<QuoteCacheItem>;

  return {
    stockSymbol:
      typeof data.stockSymbol === "string" && data.stockSymbol.trim().length > 0
        ? data.stockSymbol.trim()
        : stockSymbolFallback,
    currentPrice: typeof data.currentPrice === "number" ? data.currentPrice : 0,
    currentPriceAsOf:
      typeof data.currentPriceAsOf === "string" && data.currentPriceAsOf.trim().length > 0
        ? data.currentPriceAsOf
        : new Date().toISOString(),
    currentDayHighPrice:
      typeof data.currentDayHighPrice === "number" ? data.currentDayHighPrice : null,
    currentDayLowPrice:
      typeof data.currentDayLowPrice === "number" ? data.currentDayLowPrice : null,
    per: typeof data.per === "number" ? data.per : null,
    pbr: typeof data.pbr === "number" ? data.pbr : null,
    marketCap: typeof data.marketCap === "number" ? data.marketCap : null,
    volume: typeof data.volume === "number" ? data.volume : null,
    updatedAt:
      typeof data.updatedAt === "string" && data.updatedAt.trim().length > 0
        ? data.updatedAt
        : new Date().toISOString(),
  };
}

export async function upsertQuoteCacheItems(
  quotes: Map<string, QuotePriceResult>,
): Promise<void> {
  if (quotes.size === 0) {
    return;
  }

  const batches = [];
  let batch = db.batch();
  let operationCount = 0;
  const now = new Date().toISOString();

  for (const [stockSymbol, quote] of quotes.entries()) {
    batch.set(
      quoteCacheDoc(stockSymbol),
      {
        stockSymbol,
        currentPrice: quote.currentPrice,
        currentPriceAsOf: quote.asOf,
        currentDayHighPrice: quote.highPrice,
        currentDayLowPrice: quote.lowPrice,
        per: quote.per,
        pbr: quote.pbr,
        marketCap: quote.marketCap,
        volume: quote.volume,
        updatedAt: now,
      } satisfies QuoteCacheItem,
      { merge: true },
    );
    operationCount += 1;

    if (operationCount === 450) {
      batches.push(batch.commit());
      batch = db.batch();
      operationCount = 0;
    }
  }

  if (operationCount > 0) {
    batches.push(batch.commit());
  }

  await Promise.all(batches);
}
