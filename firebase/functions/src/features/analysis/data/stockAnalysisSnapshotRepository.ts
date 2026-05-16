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

  return snapshot.data() as StockAnalysisSnapshot;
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
    .map((snapshot) => [snapshot.id.split("_").slice(1).join("_"), snapshot.data() as StockAnalysisSnapshot] as const);

  return new Map(entries);
}
