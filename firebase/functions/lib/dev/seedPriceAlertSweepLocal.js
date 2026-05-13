"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const DEFAULT_UID = "local-debug-user";
const DEFAULT_SYMBOL = "005930";
const DEFAULT_STOCK_NAME = "삼성전자";
async function main() {
    if (!process.env.GCLOUD_PROJECT) {
        process.env.GCLOUD_PROJECT = "stockhelper-93cde";
    }
    if (!process.env.FIREBASE_CONFIG) {
        process.env.FIREBASE_CONFIG = JSON.stringify({
            projectId: process.env.GCLOUD_PROJECT,
        });
    }
    if (!process.env.FIRESTORE_EMULATOR_HOST) {
        process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8080";
    }
    const now = new Date().toISOString();
    const { db } = await import("../shared/firestore/admin.js");
    const { watchlistDoc, userAlertSettingsDoc } = await import("../shared/firestore/collections.js");
    await userAlertSettingsDoc(DEFAULT_UID).set({
        riseThresholdPercent: 10,
        dropThresholdPercent: 10,
        notificationsEnabled: true,
        updatedAt: now,
    });
    await watchlistDoc(DEFAULT_UID, DEFAULT_SYMBOL).set({
        stockSymbol: DEFAULT_SYMBOL,
        stockName: DEFAULT_STOCK_NAME,
        market: "domestic",
        addedAt: now,
        averagePurchasePrice: 55000,
        currentPrice: null,
        currentPriceAsOf: null,
        currentDayHighPrice: null,
        currentDayLowPrice: null,
        per: null,
        pbr: null,
        marketCap: null,
        volume: null,
        lowestPriceSinceAdded: null,
        highestPriceSinceOwned: null,
        lastRiseAlertTriggeredAt: null,
        lastRiseAlertReferencePrice: null,
        lastDropAlertTriggeredAt: null,
        lastDropAlertReferencePrice: null,
        notificationsEnabled: true,
    });
    console.log("seedPriceAlertSweepLocal completed", {
        firestoreEmulatorHost: process.env.FIRESTORE_EMULATOR_HOST,
        uid: DEFAULT_UID,
        stockSymbol: DEFAULT_SYMBOL,
    });
    await db.terminate();
}
void main().catch((error) => {
    console.error("seedPriceAlertSweepLocal failed", error);
    process.exitCode = 1;
});
