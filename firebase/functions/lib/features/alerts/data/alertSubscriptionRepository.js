"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listTrackedSymbols = listTrackedSymbols;
exports.listAlertSubscriptionsBySymbol = listAlertSubscriptionsBySymbol;
exports.ensureAlertTrackingIndexes = ensureAlertTrackingIndexes;
exports.applyAlertTrackingOnWatchlistUpsert = applyAlertTrackingOnWatchlistUpsert;
exports.applyAlertTrackingOnWatchlistDelete = applyAlertTrackingOnWatchlistDelete;
const admin_1 = require("../../../shared/firestore/admin");
const collections_1 = require("../../../shared/firestore/collections");
async function listTrackedSymbols() {
    const snapshot = await (0, collections_1.trackedSymbolsCollection)().get();
    return snapshot.docs.map((doc) => doc.data());
}
async function listAlertSubscriptionsBySymbol(stockSymbol) {
    const snapshot = await (0, collections_1.alertSubscribersCollection)(stockSymbol).get();
    return snapshot.docs.map((doc) => doc.data());
}
async function ensureAlertTrackingIndexes() {
    const existing = await (0, collections_1.trackedSymbolsCollection)().limit(1).get();
    if (!existing.empty) {
        return;
    }
    const watchlistSnapshots = await admin_1.db.collectionGroup(collections_1.COLLECTIONS.watchlistItems).get();
    if (watchlistSnapshots.empty) {
        return;
    }
    const trackedSymbolMap = new Map();
    const alertSubscriptions = [];
    const now = new Date().toISOString();
    for (const doc of watchlistSnapshots.docs) {
        const uid = doc.ref.parent.parent?.id;
        if (!uid) {
            continue;
        }
        const data = doc.data();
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
    const writes = [];
    for (const trackedSymbol of trackedSymbolMap.values()) {
        writes.push({
            ref: (0, collections_1.trackedSymbolDoc)(trackedSymbol.stockSymbol),
            data: trackedSymbol,
        });
    }
    for (const subscription of alertSubscriptions) {
        writes.push({
            ref: (0, collections_1.alertSubscriberDoc)(subscription.stockSymbol, subscription.uid),
            data: subscription,
        });
    }
    await commitWriteChunks(writes);
}
async function applyAlertTrackingOnWatchlistUpsert(transaction, uid, watchlistItem, previousItem) {
    const trackedSymbolRef = (0, collections_1.trackedSymbolDoc)(watchlistItem.stockSymbol);
    const trackedSymbolSnapshot = await transaction.get(trackedSymbolRef);
    const trackedSymbol = trackedSymbolSnapshot.exists
        ? trackedSymbolSnapshot.data()
        : null;
    const now = new Date().toISOString();
    const isNewWatchlistItem = previousItem === undefined;
    const hadAlertSubscription = previousItem?.notificationsEnabled === true;
    const needsAlertSubscription = watchlistItem.notificationsEnabled === true;
    const nextTrackedSymbol = {
        stockSymbol: watchlistItem.stockSymbol,
        stockName: watchlistItem.stockName,
        totalSubscriberCount: (trackedSymbol?.totalSubscriberCount ?? 0) + (isNewWatchlistItem ? 1 : 0),
        alertSubscriberCount: (trackedSymbol?.alertSubscriberCount ?? 0) +
            (needsAlertSubscription && !hadAlertSubscription ? 1 : 0) -
            (!needsAlertSubscription && hadAlertSubscription ? 1 : 0),
        updatedAt: now,
    };
    transaction.set(trackedSymbolRef, nextTrackedSymbol, { merge: true });
    const alertSubscriberRef = (0, collections_1.alertSubscriberDoc)(watchlistItem.stockSymbol, uid);
    if (needsAlertSubscription) {
        transaction.set(alertSubscriberRef, {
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
        }, { merge: true });
    }
    else if (hadAlertSubscription) {
        transaction.delete(alertSubscriberRef);
    }
}
async function applyAlertTrackingOnWatchlistDelete(transaction, uid, watchlistItem) {
    const trackedSymbolRef = (0, collections_1.trackedSymbolDoc)(watchlistItem.stockSymbol);
    const trackedSymbolSnapshot = await transaction.get(trackedSymbolRef);
    const trackedSymbol = trackedSymbolSnapshot.exists
        ? trackedSymbolSnapshot.data()
        : null;
    if (trackedSymbol !== null) {
        const nextTotalSubscriberCount = Math.max(0, trackedSymbol.totalSubscriberCount - 1);
        const nextAlertSubscriberCount = Math.max(0, trackedSymbol.alertSubscriberCount - (watchlistItem.notificationsEnabled ? 1 : 0));
        if (nextTotalSubscriberCount === 0) {
            transaction.delete(trackedSymbolRef);
        }
        else {
            transaction.set(trackedSymbolRef, {
                stockSymbol: trackedSymbol.stockSymbol,
                stockName: watchlistItem.stockName,
                totalSubscriberCount: nextTotalSubscriberCount,
                alertSubscriberCount: nextAlertSubscriberCount,
                updatedAt: new Date().toISOString(),
            }, { merge: true });
        }
    }
    if (watchlistItem.notificationsEnabled) {
        transaction.delete((0, collections_1.alertSubscriberDoc)(watchlistItem.stockSymbol, uid));
    }
}
async function commitWriteChunks(writes) {
    const commits = [];
    let batch = admin_1.db.batch();
    let operationCount = 0;
    for (const write of writes) {
        batch.set(write.ref, write.data, { merge: true });
        operationCount += 1;
        if (operationCount === 450) {
            commits.push(batch.commit());
            batch = admin_1.db.batch();
            operationCount = 0;
        }
    }
    if (operationCount > 0) {
        commits.push(batch.commit());
    }
    await Promise.all(commits);
}
