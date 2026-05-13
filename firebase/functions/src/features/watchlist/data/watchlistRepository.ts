import { watchlistCollection, watchlistDoc } from "../../../shared/firestore/collections";
import {
  applyAlertTrackingOnWatchlistDelete,
  applyAlertTrackingOnWatchlistUpsert,
} from "../../alerts/data/alertSubscriptionRepository";
import { db } from "../../../shared/firestore/admin";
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

  return db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(docRef);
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
      currentDayHighPrice: existing?.currentDayHighPrice ?? null,
      currentDayLowPrice: existing?.currentDayLowPrice ?? null,
      per: existing?.per ?? null,
      pbr: existing?.pbr ?? null,
      marketCap: existing?.marketCap ?? null,
      volume: existing?.volume ?? null,
      lowestPriceSinceAdded: existing?.lowestPriceSinceAdded ?? null,
      highestPriceSinceOwned: existing?.highestPriceSinceOwned ?? null,
      lastRiseAlertTriggeredAt: existing?.lastRiseAlertTriggeredAt ?? null,
      lastRiseAlertReferencePrice: existing?.lastRiseAlertReferencePrice ?? null,
      lastDropAlertTriggeredAt: existing?.lastDropAlertTriggeredAt ?? null,
      lastDropAlertReferencePrice: existing?.lastDropAlertReferencePrice ?? null,
      notificationsEnabled:
        input.notificationsEnabled ?? existing?.notificationsEnabled ?? true,
    };

    transaction.set(docRef, watchlistItem, { merge: true });
    await applyAlertTrackingOnWatchlistUpsert(transaction, uid, watchlistItem, existing);
    return watchlistItem;
  });
}

export async function deleteWatchlistItem(uid: string, stockSymbol: string): Promise<void> {
  const docRef = watchlistDoc(uid, stockSymbol);
  await db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(docRef);
    if (!snapshot.exists) {
      return;
    }

    const existing = snapshot.data() as WatchlistItem;
    transaction.delete(docRef);
    await applyAlertTrackingOnWatchlistDelete(transaction, uid, existing);
  });
}
