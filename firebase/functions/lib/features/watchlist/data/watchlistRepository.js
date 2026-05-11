"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listWatchlistItems = listWatchlistItems;
exports.upsertWatchlistItem = upsertWatchlistItem;
exports.deleteWatchlistItem = deleteWatchlistItem;
const collections_1 = require("../../../shared/firestore/collections");
async function listWatchlistItems(uid) {
    const snapshot = await (0, collections_1.watchlistCollection)(uid).orderBy("addedAt", "asc").get();
    return snapshot.docs.map((doc) => doc.data());
}
async function upsertWatchlistItem(uid, input) {
    const docRef = (0, collections_1.watchlistDoc)(uid, input.stockSymbol);
    const snapshot = await docRef.get();
    const now = new Date().toISOString();
    const existing = snapshot.data();
    const watchlistItem = {
        stockSymbol: input.stockSymbol,
        stockName: input.stockName,
        market: input.market ?? existing?.market ?? "domestic",
        addedAt: existing?.addedAt ?? now,
        averagePurchasePrice: input.averagePurchasePrice !== undefined
            ? input.averagePurchasePrice
            : (existing?.averagePurchasePrice ?? null),
        currentPrice: existing?.currentPrice ?? null,
        currentPriceAsOf: existing?.currentPriceAsOf ?? null,
        lowestPriceSinceAdded: existing?.lowestPriceSinceAdded ?? null,
        highestPriceSinceOwned: existing?.highestPriceSinceOwned ?? null,
        lastRiseAlertTriggeredAt: existing?.lastRiseAlertTriggeredAt ?? null,
        lastDropAlertTriggeredAt: existing?.lastDropAlertTriggeredAt ?? null,
        notificationsEnabled: input.notificationsEnabled ?? existing?.notificationsEnabled ?? true,
    };
    await docRef.set(watchlistItem, { merge: true });
    return watchlistItem;
}
async function deleteWatchlistItem(uid, stockSymbol) {
    await (0, collections_1.watchlistDoc)(uid, stockSymbol).delete();
}
