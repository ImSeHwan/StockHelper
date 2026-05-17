import { db } from "../../../shared/firestore/admin";
import { stockAnalysisSnapshotDoc } from "../../../shared/firestore/collections";
import type { StockAnalysisSnapshot } from "../domain/stockAnalysisSnapshot";

export async function getStockAnalysisSnapshot(
  market: string,
  stockSymbol: string,
): Promise<StockAnalysisSnapshot | null> {
  const snapshot = await stockAnalysisSnapshotDoc(market, stockSymbol).get();
  if (!snapshot.exists) {
    return null;
  }

  return normalizeStockAnalysisSnapshot(snapshot.data(), market, stockSymbol);
}

export async function saveStockAnalysisSnapshot(
  snapshot: StockAnalysisSnapshot,
): Promise<void> {
  await stockAnalysisSnapshotDoc(snapshot.market, snapshot.stockSymbol).set(snapshot, {
    merge: true,
  });
}

export async function listStockAnalysisSnapshotsBySymbols(
  market: string,
  stockSymbols: string[],
): Promise<Map<string, StockAnalysisSnapshot>> {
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
    ...uniqueSymbols.map((stockSymbol) => stockAnalysisSnapshotDoc(market, stockSymbol)),
  );

  const entries = snapshots
    .filter((snapshot) => snapshot.exists)
    .map((snapshot) => [
      snapshot.id.split("_").slice(1).join("_"),
      normalizeStockAnalysisSnapshot(snapshot.data(), market, snapshot.id.split("_").slice(1).join("_")),
    ] as const);

  return new Map(entries);
}

export function normalizeStockAnalysisSnapshot(
  value: unknown,
  marketFallback: string,
  stockSymbolFallback: string,
): StockAnalysisSnapshot {
  const data = (value ?? {}) as Partial<StockAnalysisSnapshot>;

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
    fetchedAt:
      typeof data.fetchedAt === "string" && data.fetchedAt.trim().length > 0
        ? data.fetchedAt
        : new Date().toISOString(),
    updatedAt:
      typeof data.updatedAt === "string" && data.updatedAt.trim().length > 0
        ? data.updatedAt
        : new Date().toISOString(),
    supplyTrend: {
      investorTradeByStockDaily:
        data.supplyTrend?.investorTradeByStockDaily ?? null,
      foreignBrokerPurchaseTrend:
        data.supplyTrend?.foreignBrokerPurchaseTrend ?? null,
    },
    programTrade: {
      programTradeByStock: data.programTrade?.programTradeByStock ?? null,
      programTradeByStockDaily: data.programTrade?.programTradeByStockDaily ?? null,
    },
  };
}
