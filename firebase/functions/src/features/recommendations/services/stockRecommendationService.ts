import { logger } from "../../../core/logger/logger";
import { fetchDomesticQuotePrice } from "../../../clients/kis/kisClient";
import { KIS_APP_KEY, KIS_APP_SECRET } from "../../../config/env";
import { listStocksFromProvider } from "../../search/providers/kisStockSearchProvider";
import { fetchStockDailyCandles } from "../../analysis/services/stockDailyCandleService";
import type { StockSearchItem } from "../../search/domain/stockSearchItem";
import {
  getCurrentStockRecommendations,
  saveCurrentStockRecommendations,
} from "../data/stockRecommendationRepository";
import type {
  CurrentRecommendationsSnapshot,
  StockRecommendationItem,
} from "../domain/stockRecommendation";
import { buildTechnicalRecommendation } from "./technicalRecommendationEngine";

const DEFAULT_TOP_COUNT = 10;
const DEFAULT_UNIVERSE_LIMIT = 200;
const QUOTE_CONCURRENCY = 10;
const CANDLE_CONCURRENCY = 5;

export async function buildAndSaveCurrentStockRecommendations(): Promise<CurrentRecommendationsSnapshot> {
  const generatedAt = new Date().toISOString();
  const universe = await loadKospiUniverse(DEFAULT_UNIVERSE_LIMIT);

  logger.info("Starting stock recommendation sweep", {
    universeCount: universe.length,
  });

  const recommendations = await mapWithConcurrency(universe, CANDLE_CONCURRENCY, async (item) => {
    try {
      const candles = await fetchStockDailyCandles(item.symbol, {
        lookbackDays: 420,
        maxCandles: 120,
      });
      const recommendation = buildTechnicalRecommendation({
        stockSymbol: item.symbol,
        stockName: item.name,
        market: item.market,
        candles,
        currentPrice: item.currentPrice,
        marketCap: item.marketCap,
        updatedAt: generatedAt,
      });
      return recommendation;
    } catch (error) {
      logger.warn("Failed to build stock recommendation", {
        stockSymbol: item.symbol,
        error: error instanceof Error ? error.message : "unknown",
      });
      return null;
    }
  });

  const rankedItems = recommendations
    .filter((item): item is Omit<StockRecommendationItem, "rank"> => item !== null)
    .sort(compareRecommendationItems)
    .map((item, index) => ({
      ...item,
      rank: index + 1,
    }));

  const topItems = rankedItems.slice(0, DEFAULT_TOP_COUNT);

  await saveCurrentStockRecommendations({
    market: "KOSPI",
    universeLabel: `KOSPI 시총 상위 ${DEFAULT_UNIVERSE_LIMIT}`,
    universeCount: universe.length,
    generatedAt,
    topItems,
    allItems: rankedItems,
  });

  logger.info("Finished stock recommendation sweep", {
    universeCount: universe.length,
    recommendationCount: rankedItems.length,
    topItemCount: topItems.length,
  });

  return {
    market: "KOSPI",
    universeLabel: `KOSPI 시총 상위 ${DEFAULT_UNIVERSE_LIMIT}`,
    universeCount: universe.length,
    topItemCount: topItems.length,
    generatedAt,
    updatedAt: new Date().toISOString(),
    items: topItems,
  };
}

export async function getStoredCurrentStockRecommendations():
Promise<CurrentRecommendationsSnapshot | null> {
  return getCurrentStockRecommendations();
}

interface UniverseItem extends StockSearchItem {
  currentPrice: number | null;
  marketCap: number | null;
}

interface QuotedUniverseItem extends StockSearchItem {
  currentPrice: number;
  marketCap: number | null;
}

async function loadKospiUniverse(limit: number): Promise<UniverseItem[]> {
  const kospiItems = await listStocksFromProvider({ market: "KOSPI" });
  const quotedItems = await mapWithConcurrency(
    kospiItems,
    QUOTE_CONCURRENCY,
    async (item): Promise<QuotedUniverseItem | null> => {
      try {
        const quote = await fetchDomesticQuotePrice({
          appKey: KIS_APP_KEY.value(),
          appSecret: KIS_APP_SECRET.value(),
          stockSymbol: item.symbol,
        });

        return {
          ...item,
          currentPrice: quote.currentPrice,
          marketCap: quote.marketCap,
        };
      } catch (error) {
        logger.warn("Failed to fetch quote while building KOSPI universe", {
          stockSymbol: item.symbol,
          error: error instanceof Error ? error.message : "unknown",
        });
        return null;
      }
    },
  );

  return quotedItems
    .filter((item): item is QuotedUniverseItem => item !== null)
    .filter((item) => item.marketCap !== null && item.marketCap > 0)
    .sort((left, right) => (right.marketCap ?? 0) - (left.marketCap ?? 0))
    .map((item) => ({
      ...item,
      currentPrice: item.currentPrice ?? null,
    }))
    .slice(0, limit);
}

function compareRecommendationItems(
  left: Omit<StockRecommendationItem, "rank">,
  right: Omit<StockRecommendationItem, "rank">,
): number {
  if (left.score !== right.score) {
    return right.score - left.score;
  }

  if (left.buyScore !== right.buyScore) {
    return right.buyScore - left.buyScore;
  }

  if (left.sellScore !== right.sellScore) {
    return left.sellScore - right.sellScore;
  }

  return (right.marketCap ?? 0) - (left.marketCap ?? 0);
}

async function mapWithConcurrency<T, R>(
  items: readonly T[],
  concurrency: number,
  worker: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
  const results = Array<R>(items.length);
  let nextIndex = 0;

  async function runWorker(): Promise<void> {
    while (true) {
      const currentIndex = nextIndex;
      nextIndex += 1;

      if (currentIndex >= items.length) {
        return;
      }

      results[currentIndex] = await worker(items[currentIndex], currentIndex);
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(concurrency, items.length) }, () => runWorker()),
  );

  return results;
}
