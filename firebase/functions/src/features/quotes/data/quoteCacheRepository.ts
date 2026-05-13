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
      const data = snapshot.data() as QuoteCacheItem;
      return [snapshot.id, data] as const;
    });

  return new Map(entries);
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
