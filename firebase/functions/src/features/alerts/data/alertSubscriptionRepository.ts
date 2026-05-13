import { db } from "../../../shared/firestore/admin";
import {
  COLLECTIONS,
  alertSubscriberDoc,
  alertSubscribersCollection,
  trackedSymbolDoc,
  trackedSymbolsCollection,
} from "../../../shared/firestore/collections";
import type { WatchlistItem } from "../../watchlist/domain/watchlistItem";

export interface TrackedSymbolItem {
  stockSymbol: string;
  stockName: string;
  totalSubscriberCount: number;
  alertSubscriberCount: number;
  updatedAt: string;
}

export interface AlertSubscriptionItem {
  uid: string;
  stockSymbol: string;
  stockName: string;
  averagePurchasePrice: number | null;
  lowestPriceSinceAdded: number | null;
  highestPriceSinceOwned: number | null;
  lastRiseAlertTriggeredAt: string | null;
  lastRiseAlertReferencePrice: number | null;
  lastDropAlertTriggeredAt: string | null;
  lastDropAlertReferencePrice: number | null;
  updatedAt: string;
}

export async function listTrackedSymbols(): Promise<TrackedSymbolItem[]> {
  const snapshot = await trackedSymbolsCollection().get();
  return snapshot.docs.map((doc) => doc.data() as TrackedSymbolItem);
}

export async function listAlertSubscriptionsBySymbol(
  stockSymbol: string,
): Promise<AlertSubscriptionItem[]> {
  const snapshot = await alertSubscribersCollection(stockSymbol).get();
  return snapshot.docs.map((doc) => doc.data() as AlertSubscriptionItem);
}

export async function ensureAlertTrackingIndexes(): Promise<void> {
  const existing = await trackedSymbolsCollection().limit(1).get();
  if (!existing.empty) {
    return;
  }

  const watchlistSnapshots = await db.collectionGroup(COLLECTIONS.watchlistItems).get();
  if (watchlistSnapshots.empty) {
    return;
  }

  const trackedSymbolMap = new Map<string, TrackedSymbolItem>();
  const alertSubscriptions: AlertSubscriptionItem[] = [];
  const now = new Date().toISOString();

  for (const doc of watchlistSnapshots.docs) {
    const uid = doc.ref.parent.parent?.id;
    if (!uid) {
      continue;
    }

    const data = doc.data() as WatchlistItem;
    const trackedSymbol = trackedSymbolMap.get(data.stockSymbol) ?? {
      stockSymbol: data.stockSymbol,
      stockName: data.stockName,
      totalSubscriberCount: 0,
      alertSubscriberCount: 0,
      updatedAt: now,
    };

    trackedSymbol.totalSubscriberCount += 1;
    trackedSymbol.stockName = data.stockName;
    trackedSymbol.updatedAt = now;

    if (data.notificationsEnabled) {
      trackedSymbol.alertSubscriberCount += 1;
      alertSubscriptions.push({
        uid,
        stockSymbol: data.stockSymbol,
        stockName: data.stockName,
        averagePurchasePrice: data.averagePurchasePrice,
        lowestPriceSinceAdded: data.lowestPriceSinceAdded,
        highestPriceSinceOwned: data.highestPriceSinceOwned,
        lastRiseAlertTriggeredAt: data.lastRiseAlertTriggeredAt,
        lastRiseAlertReferencePrice: data.lastRiseAlertReferencePrice,
        lastDropAlertTriggeredAt: data.lastDropAlertTriggeredAt,
        lastDropAlertReferencePrice: data.lastDropAlertReferencePrice,
        updatedAt: now,
      });
    }

    trackedSymbolMap.set(data.stockSymbol, trackedSymbol);
  }

  const writes: Array<{ ref: FirebaseFirestore.DocumentReference; data: object }> = [];

  for (const trackedSymbol of trackedSymbolMap.values()) {
    writes.push({
      ref: trackedSymbolDoc(trackedSymbol.stockSymbol),
      data: trackedSymbol,
    });
  }

  for (const subscription of alertSubscriptions) {
    writes.push({
      ref: alertSubscriberDoc(subscription.stockSymbol, subscription.uid),
      data: subscription,
    });
  }

  await commitWriteChunks(writes);
}

export async function applyAlertTrackingOnWatchlistUpsert(
  transaction: FirebaseFirestore.Transaction,
  uid: string,
  watchlistItem: WatchlistItem,
  previousItem?: WatchlistItem,
): Promise<void> {
  const trackedSymbolRef = trackedSymbolDoc(watchlistItem.stockSymbol);
  const trackedSymbolSnapshot = await transaction.get(trackedSymbolRef);
  const trackedSymbol = trackedSymbolSnapshot.exists
    ? (trackedSymbolSnapshot.data() as TrackedSymbolItem)
    : null;
  const now = new Date().toISOString();
  const isNewWatchlistItem = previousItem === undefined;
  const hadAlertSubscription = previousItem?.notificationsEnabled === true;
  const needsAlertSubscription = watchlistItem.notificationsEnabled === true;

  const nextTrackedSymbol: TrackedSymbolItem = {
    stockSymbol: watchlistItem.stockSymbol,
    stockName: watchlistItem.stockName,
    totalSubscriberCount:
      (trackedSymbol?.totalSubscriberCount ?? 0) + (isNewWatchlistItem ? 1 : 0),
    alertSubscriberCount:
      (trackedSymbol?.alertSubscriberCount ?? 0) +
      (needsAlertSubscription && !hadAlertSubscription ? 1 : 0) -
      (!needsAlertSubscription && hadAlertSubscription ? 1 : 0),
    updatedAt: now,
  };

  transaction.set(trackedSymbolRef, nextTrackedSymbol, { merge: true });

  const alertSubscriberRef = alertSubscriberDoc(watchlistItem.stockSymbol, uid);
  if (needsAlertSubscription) {
    transaction.set(
      alertSubscriberRef,
      {
        uid,
        stockSymbol: watchlistItem.stockSymbol,
        stockName: watchlistItem.stockName,
        averagePurchasePrice: watchlistItem.averagePurchasePrice,
        lowestPriceSinceAdded: watchlistItem.lowestPriceSinceAdded,
        highestPriceSinceOwned: watchlistItem.highestPriceSinceOwned,
        lastRiseAlertTriggeredAt: watchlistItem.lastRiseAlertTriggeredAt,
        lastRiseAlertReferencePrice: watchlistItem.lastRiseAlertReferencePrice,
        lastDropAlertTriggeredAt: watchlistItem.lastDropAlertTriggeredAt,
        lastDropAlertReferencePrice: watchlistItem.lastDropAlertReferencePrice,
        updatedAt: now,
      } satisfies AlertSubscriptionItem,
      { merge: true },
    );
  } else if (hadAlertSubscription) {
    transaction.delete(alertSubscriberRef);
  }
}

export async function applyAlertTrackingOnWatchlistDelete(
  transaction: FirebaseFirestore.Transaction,
  uid: string,
  watchlistItem: WatchlistItem,
): Promise<void> {
  const trackedSymbolRef = trackedSymbolDoc(watchlistItem.stockSymbol);
  const trackedSymbolSnapshot = await transaction.get(trackedSymbolRef);
  const trackedSymbol = trackedSymbolSnapshot.exists
    ? (trackedSymbolSnapshot.data() as TrackedSymbolItem)
    : null;

  if (trackedSymbol !== null) {
    const nextTotalSubscriberCount = Math.max(0, trackedSymbol.totalSubscriberCount - 1);
    const nextAlertSubscriberCount = Math.max(
      0,
      trackedSymbol.alertSubscriberCount - (watchlistItem.notificationsEnabled ? 1 : 0),
    );

    if (nextTotalSubscriberCount === 0) {
      transaction.delete(trackedSymbolRef);
    } else {
      transaction.set(
        trackedSymbolRef,
        {
          stockSymbol: trackedSymbol.stockSymbol,
          stockName: watchlistItem.stockName,
          totalSubscriberCount: nextTotalSubscriberCount,
          alertSubscriberCount: nextAlertSubscriberCount,
          updatedAt: new Date().toISOString(),
        } satisfies TrackedSymbolItem,
        { merge: true },
      );
    }
  }

  if (watchlistItem.notificationsEnabled) {
    transaction.delete(alertSubscriberDoc(watchlistItem.stockSymbol, uid));
  }
}

async function commitWriteChunks(
  writes: Array<{ ref: FirebaseFirestore.DocumentReference; data: object }>,
): Promise<void> {
  const commits: Promise<FirebaseFirestore.WriteResult[]>[] = [];
  let batch = db.batch();
  let operationCount = 0;

  for (const write of writes) {
    batch.set(write.ref, write.data, { merge: true });
    operationCount += 1;

    if (operationCount === 450) {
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
