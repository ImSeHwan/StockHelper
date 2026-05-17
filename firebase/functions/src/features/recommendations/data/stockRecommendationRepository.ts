import { db } from "../../../shared/firestore/admin";
import {
  currentStockRecommendationsDoc,
  currentStockRecommendationsItemsCollection,
} from "../../../shared/firestore/collections";
import type {
  CurrentRecommendationsSnapshot,
  StockRecommendationItem,
} from "../domain/stockRecommendation";

export async function saveCurrentStockRecommendations(input: {
  market: string;
  universeLabel: string;
  universeCount: number;
  generatedAt: string;
  topItems: StockRecommendationItem[];
  allItems: StockRecommendationItem[];
}): Promise<void> {
  const updatedAt = new Date().toISOString();
  await currentStockRecommendationsDoc().set({
    market: input.market,
    universeLabel: input.universeLabel,
    universeCount: input.universeCount,
    topItemCount: input.topItems.length,
    generatedAt: input.generatedAt,
    updatedAt,
    items: input.topItems,
  } satisfies CurrentRecommendationsSnapshot);

  const collection = currentStockRecommendationsItemsCollection();
  const snapshot = await collection.get();
  const commits: Array<Promise<unknown>> = [];
  let batch = db.batch();
  let operationCount = 0;

  for (const document of snapshot.docs) {
    batch.delete(document.ref);
    operationCount += 1;

    if (operationCount === 400) {
      commits.push(batch.commit());
      batch = db.batch();
      operationCount = 0;
    }
  }

  for (const item of input.allItems) {
    batch.set(collection.doc(item.stockSymbol), item);
    operationCount += 1;

    if (operationCount === 400) {
      commits.push(batch.commit());
      batch = db.batch();
      operationCount = 0;
    }
  }

  if (operationCount > 0) {
    commits.push(batch.commit());
  }

  await Promise.all(commits);
}

export async function getCurrentStockRecommendations():
Promise<CurrentRecommendationsSnapshot | null> {
  const snapshot = await currentStockRecommendationsDoc().get();
  if (!snapshot.exists) {
    return null;
  }

  return normalizeCurrentRecommendationsSnapshot(snapshot.data());
}

function normalizeCurrentRecommendationsSnapshot(
  value: unknown,
): CurrentRecommendationsSnapshot {
  const data = (value ?? {}) as Partial<CurrentRecommendationsSnapshot>;
  const items = Array.isArray(data.items)
    ? data.items.map((item, index) =>
        normalizeStockRecommendationItem(item, index + 1),
      )
    : [];

  return {
    market: typeof data.market === "string" ? data.market : "KOSPI",
    universeLabel:
      typeof data.universeLabel === "string" ? data.universeLabel : "KOSPI 시총 상위 200",
    universeCount: typeof data.universeCount === "number" ? data.universeCount : 0,
    topItemCount: typeof data.topItemCount === "number" ? data.topItemCount : items.length,
    generatedAt: typeof data.generatedAt === "string" ? data.generatedAt : "",
    updatedAt: typeof data.updatedAt === "string" ? data.updatedAt : "",
    items,
  };
}

function normalizeStockRecommendationItem(
  value: unknown,
  fallbackRank: number,
): StockRecommendationItem {
  const data = (value ?? {}) as Partial<StockRecommendationItem>;

  return {
    stockSymbol: typeof data.stockSymbol === "string" ? data.stockSymbol : "",
    stockName: typeof data.stockName === "string" ? data.stockName : "",
    market: typeof data.market === "string" ? data.market : "KOSPI",
    rank: typeof data.rank === "number" ? data.rank : fallbackRank,
    score: typeof data.score === "number" ? data.score : 0,
    signal:
      data.signal === "BUY" || data.signal === "SELL" || data.signal === "HOLD"
        ? data.signal
        : "HOLD",
    signalLabel: typeof data.signalLabel === "string" ? data.signalLabel : "",
    summaryReason: typeof data.summaryReason === "string" ? data.summaryReason : "",
    reasons: Array.isArray(data.reasons)
      ? data.reasons.filter((item): item is string => typeof item === "string")
      : [],
    buyScore: typeof data.buyScore === "number" ? data.buyScore : 0,
    sellScore: typeof data.sellScore === "number" ? data.sellScore : 0,
    currentPrice: typeof data.currentPrice === "number" ? data.currentPrice : null,
    marketCap: typeof data.marketCap === "number" ? data.marketCap : null,
    metrics: {
      ma5: typeof data.metrics?.ma5 === "number" ? data.metrics.ma5 : null,
      ma20: typeof data.metrics?.ma20 === "number" ? data.metrics.ma20 : null,
      ma60: typeof data.metrics?.ma60 === "number" ? data.metrics.ma60 : null,
      rsi: typeof data.metrics?.rsi === "number" ? data.metrics.rsi : null,
      macd: typeof data.metrics?.macd === "number" ? data.metrics.macd : null,
      signalLine:
        typeof data.metrics?.signalLine === "number" ? data.metrics.signalLine : null,
      upperBand:
        typeof data.metrics?.upperBand === "number" ? data.metrics.upperBand : null,
      middleBand:
        typeof data.metrics?.middleBand === "number" ? data.metrics.middleBand : null,
      lowerBand:
        typeof data.metrics?.lowerBand === "number" ? data.metrics.lowerBand : null,
      volumeRatio:
        typeof data.metrics?.volumeRatio === "number" ? data.metrics.volumeRatio : null,
      latestClose:
        typeof data.metrics?.latestClose === "number" ? data.metrics.latestClose : null,
      latestDate:
        typeof data.metrics?.latestDate === "string" ? data.metrics.latestDate : null,
      marketCap:
        typeof data.metrics?.marketCap === "number" ? data.metrics.marketCap : null,
    },
    updatedAt: typeof data.updatedAt === "string" ? data.updatedAt : "",
  };
}
