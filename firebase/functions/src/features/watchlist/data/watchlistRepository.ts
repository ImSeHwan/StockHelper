import {
  trackedSymbolDoc,
  watchlistCollection,
  watchlistDoc,
} from "../../../shared/firestore/collections";
import {
  applyAlertTrackingOnWatchlistDelete,
  applyAlertTrackingOnWatchlistUpsert,
  type TrackedSymbolItem,
} from "../../alerts/data/alertSubscriptionRepository";
import { db } from "../../../shared/firestore/admin";
import type {
  UpsertWatchlistItemInput,
  WatchlistItem,
} from "../domain/watchlistItem";

export async function listWatchlistItems(uid: string): Promise<WatchlistItem[]> {
  const snapshot = await watchlistCollection(uid).orderBy("addedAt", "asc").get();

  return snapshot.docs.map((doc) => normalizeWatchlistItem(doc.data(), doc.id));
}

export async function upsertWatchlistItem(
  uid: string,
  input: UpsertWatchlistItemInput,
): Promise<WatchlistItem> {
  const docRef = watchlistDoc(uid, input.stockSymbol);

  return db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(docRef);
    const trackedSymbolRef = trackedSymbolDoc(input.stockSymbol);
    const trackedSymbolSnapshot = await transaction.get(trackedSymbolRef);
    const trackedSymbol = trackedSymbolSnapshot.exists
      ? (trackedSymbolSnapshot.data() as TrackedSymbolItem)
      : null;
    const now = new Date().toISOString();
    const existing = snapshot.exists ? normalizeWatchlistItem(snapshot.data(), input.stockSymbol) : undefined;

    const watchlistItem: WatchlistItem = {
      stockSymbol: input.stockSymbol,
      stockName: input.stockName,
      market: input.market ?? existing?.market ?? "domestic",
      addedAt: existing?.addedAt ?? now,
      averagePurchasePrice:
        input.averagePurchasePrice !== undefined
          ? input.averagePurchasePrice
          : normalizeNullableNumber(existing?.averagePurchasePrice),
      currentPrice: normalizeNullableNumber(existing?.currentPrice),
      currentPriceAsOf: normalizeNullableString(existing?.currentPriceAsOf),
      currentDayHighPrice: normalizeNullableNumber(existing?.currentDayHighPrice),
      currentDayLowPrice: normalizeNullableNumber(existing?.currentDayLowPrice),
      per: normalizeNullableNumber(existing?.per),
      pbr: normalizeNullableNumber(existing?.pbr),
      marketCap: normalizeNullableNumber(existing?.marketCap),
      volume: normalizeNullableNumber(existing?.volume),
      lowestPriceSinceAdded: normalizeNullableNumber(existing?.lowestPriceSinceAdded),
      highestPriceSinceOwned: normalizeNullableNumber(existing?.highestPriceSinceOwned),
      lastRiseAlertTriggeredAt: normalizeNullableString(existing?.lastRiseAlertTriggeredAt),
      lastRiseAlertReferencePrice: normalizeNullableNumber(
        existing?.lastRiseAlertReferencePrice,
      ),
      lastDropAlertTriggeredAt: normalizeNullableString(existing?.lastDropAlertTriggeredAt),
      lastDropAlertReferencePrice: normalizeNullableNumber(
        existing?.lastDropAlertReferencePrice,
      ),
      notificationsEnabled:
        input.notificationsEnabled ?? existing?.notificationsEnabled ?? true,
    };

    transaction.set(docRef, watchlistItem, { merge: true });
    await applyAlertTrackingOnWatchlistUpsert(
      transaction,
      uid,
      watchlistItem,
      existing,
      trackedSymbol,
    );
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
    const trackedSymbolRef = trackedSymbolDoc(existing.stockSymbol);
    const trackedSymbolSnapshot = await transaction.get(trackedSymbolRef);
    const trackedSymbol = trackedSymbolSnapshot.exists
      ? (trackedSymbolSnapshot.data() as TrackedSymbolItem)
      : null;
    transaction.delete(docRef);
    await applyAlertTrackingOnWatchlistDelete(transaction, uid, existing, trackedSymbol);
  });
}

function normalizeNullableNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function normalizeNullableString(value: unknown): string | null {
  return typeof value === "string" && value.trim().length > 0 ? value : null;
}

export function normalizeWatchlistItem(
  value: unknown,
  stockSymbolFallback: string,
): WatchlistItem {
  const data = (value ?? {}) as Partial<WatchlistItem>;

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
        : "domestic",
    addedAt:
      typeof data.addedAt === "string" && data.addedAt.trim().length > 0
        ? data.addedAt
        : new Date().toISOString(),
    averagePurchasePrice: normalizeNullableNumber(data.averagePurchasePrice),
    currentPrice: normalizeNullableNumber(data.currentPrice),
    currentPriceAsOf: normalizeNullableString(data.currentPriceAsOf),
    currentDayHighPrice: normalizeNullableNumber(data.currentDayHighPrice),
    currentDayLowPrice: normalizeNullableNumber(data.currentDayLowPrice),
    per: normalizeNullableNumber(data.per),
    pbr: normalizeNullableNumber(data.pbr),
    marketCap: normalizeNullableNumber(data.marketCap),
    volume: normalizeNullableNumber(data.volume),
    lowestPriceSinceAdded: normalizeNullableNumber(data.lowestPriceSinceAdded),
    highestPriceSinceOwned: normalizeNullableNumber(data.highestPriceSinceOwned),
    lastRiseAlertTriggeredAt: normalizeNullableString(data.lastRiseAlertTriggeredAt),
    lastRiseAlertReferencePrice: normalizeNullableNumber(
      data.lastRiseAlertReferencePrice,
    ),
    lastDropAlertTriggeredAt: normalizeNullableString(data.lastDropAlertTriggeredAt),
    lastDropAlertReferencePrice: normalizeNullableNumber(
      data.lastDropAlertReferencePrice,
    ),
    notificationsEnabled: typeof data.notificationsEnabled === "boolean"
      ? data.notificationsEnabled
      : true,
  };
}
