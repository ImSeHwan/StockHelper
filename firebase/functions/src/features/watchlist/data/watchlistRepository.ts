import { watchlistCollection, watchlistDoc } from "../../../shared/firestore/collections";
import type {
  UpsertWatchlistItemInput,
  WatchlistItem,
} from "../domain/watchlistItem";

export async function listWatchlistItems(uid: string): Promise<WatchlistItem[]> {
  const snapshot = await watchlistCollection(uid).orderBy("addedAt", "asc").get();

  return snapshot.docs.map((doc) => doc.data() as WatchlistItem);
}

export async function upsertWatchlistItem(
  uid: string,
  input: UpsertWatchlistItemInput,
): Promise<WatchlistItem> {
  const docRef = watchlistDoc(uid, input.stockSymbol);
  const snapshot = await docRef.get();
  const now = new Date().toISOString();
  const existing = snapshot.data() as WatchlistItem | undefined;

  const watchlistItem: WatchlistItem = {
    stockSymbol: input.stockSymbol,
    stockName: input.stockName,
    market: input.market ?? existing?.market ?? "domestic",
    addedAt: existing?.addedAt ?? now,
    averagePurchasePrice:
      input.averagePurchasePrice !== undefined
        ? input.averagePurchasePrice
        : (existing?.averagePurchasePrice ?? null),
    currentPrice: existing?.currentPrice ?? null,
    currentPriceAsOf: existing?.currentPriceAsOf ?? null,
    lowestPriceSinceAdded: existing?.lowestPriceSinceAdded ?? null,
    highestPriceSinceOwned: existing?.highestPriceSinceOwned ?? null,
    lastRiseAlertTriggeredAt: existing?.lastRiseAlertTriggeredAt ?? null,
    lastDropAlertTriggeredAt: existing?.lastDropAlertTriggeredAt ?? null,
    notificationsEnabled:
      input.notificationsEnabled ?? existing?.notificationsEnabled ?? true,
  };

  await docRef.set(watchlistItem, { merge: true });
  return watchlistItem;
}

export async function deleteWatchlistItem(uid: string, stockSymbol: string): Promise<void> {
  await watchlistDoc(uid, stockSymbol).delete();
}
