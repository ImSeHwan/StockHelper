"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listWatchlistItems = listWatchlistItems;
exports.upsertWatchlistItem = upsertWatchlistItem;
exports.deleteWatchlistItem = deleteWatchlistItem;
exports.normalizeWatchlistItem = normalizeWatchlistItem;
const collections_1 = require("../../../shared/firestore/collections");
const alertSubscriptionRepository_1 = require("../../alerts/data/alertSubscriptionRepository");
const admin_1 = require("../../../shared/firestore/admin");
async function listWatchlistItems(uid) {
    const snapshot = await (0, collections_1.watchlistCollection)(uid).orderBy("addedAt", "asc").get();
    return snapshot.docs.map((doc) => normalizeWatchlistItem(doc.data(), doc.id));
}
async function upsertWatchlistItem(uid, input) {
    const docRef = (0, collections_1.watchlistDoc)(uid, input.stockSymbol);
    return admin_1.db.runTransaction(async (transaction) => {
        const snapshot = await transaction.get(docRef);
        const trackedSymbolRef = (0, collections_1.trackedSymbolDoc)(input.stockSymbol);
        const trackedSymbolSnapshot = await transaction.get(trackedSymbolRef);
        const trackedSymbol = trackedSymbolSnapshot.exists
            ? trackedSymbolSnapshot.data()
            : null;
        const now = new Date().toISOString();
        const existing = snapshot.exists ? normalizeWatchlistItem(snapshot.data(), input.stockSymbol) : undefined;
        const watchlistItem = {
            stockSymbol: input.stockSymbol,
            stockName: input.stockName,
            market: input.market ?? existing?.market ?? "domestic",
            addedAt: existing?.addedAt ?? now,
            averagePurchasePrice: input.averagePurchasePrice !== undefined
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
            lastRiseAlertReferencePrice: normalizeNullableNumber(existing?.lastRiseAlertReferencePrice),
            lastDropAlertTriggeredAt: normalizeNullableString(existing?.lastDropAlertTriggeredAt),
            lastDropAlertReferencePrice: normalizeNullableNumber(existing?.lastDropAlertReferencePrice),
            notificationsEnabled: input.notificationsEnabled ?? existing?.notificationsEnabled ?? true,
        };
        transaction.set(docRef, watchlistItem, { merge: true });
        await (0, alertSubscriptionRepository_1.applyAlertTrackingOnWatchlistUpsert)(transaction, uid, watchlistItem, existing, trackedSymbol);
        return watchlistItem;
    });
}
async function deleteWatchlistItem(uid, stockSymbol) {
    const docRef = (0, collections_1.watchlistDoc)(uid, stockSymbol);
    await admin_1.db.runTransaction(async (transaction) => {
        const snapshot = await transaction.get(docRef);
        if (!snapshot.exists) {
            return;
        }
        const existing = snapshot.data();
        const trackedSymbolRef = (0, collections_1.trackedSymbolDoc)(existing.stockSymbol);
        const trackedSymbolSnapshot = await transaction.get(trackedSymbolRef);
        const trackedSymbol = trackedSymbolSnapshot.exists
            ? trackedSymbolSnapshot.data()
            : null;
        transaction.delete(docRef);
        await (0, alertSubscriptionRepository_1.applyAlertTrackingOnWatchlistDelete)(transaction, uid, existing, trackedSymbol);
    });
}
function normalizeNullableNumber(value) {
    return typeof value === "number" && Number.isFinite(value) ? value : null;
}
function normalizeNullableString(value) {
    return typeof value === "string" && value.trim().length > 0 ? value : null;
}
function normalizeWatchlistItem(value, stockSymbolFallback) {
    const data = (value ?? {});
    return {
        stockSymbol: typeof data.stockSymbol === "string" && data.stockSymbol.trim().length > 0
            ? data.stockSymbol.trim()
            : stockSymbolFallback,
        stockName: typeof data.stockName === "string" && data.stockName.trim().length > 0
            ? data.stockName.trim()
            : stockSymbolFallback,
        market: typeof data.market === "string" && data.market.trim().length > 0
            ? data.market.trim()
            : "domestic",
        addedAt: typeof data.addedAt === "string" && data.addedAt.trim().length > 0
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
        lastRiseAlertReferencePrice: normalizeNullableNumber(data.lastRiseAlertReferencePrice),
        lastDropAlertTriggeredAt: normalizeNullableString(data.lastDropAlertTriggeredAt),
        lastDropAlertReferencePrice: normalizeNullableNumber(data.lastDropAlertReferencePrice),
        notificationsEnabled: typeof data.notificationsEnabled === "boolean"
            ? data.notificationsEnabled
            : true,
    };
}
