"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.runPriceAlertSweep = void 0;
const scheduler_1 = require("firebase-functions/v2/scheduler");
const firestore_1 = require("firebase-admin/firestore");
const env_1 = require("../../../config/env");
const kisClient_1 = require("../../../clients/kis/kisClient");
const logger_1 = require("../../../core/logger/logger");
const admin_1 = require("../../../shared/firestore/admin");
const evaluateAlert_1 = require("../domain/evaluateAlert");
const userAlertSettings_1 = require("../../../shared/dto/userAlertSettings");
const deviceTokenRepository_1 = require("../../watchlist/data/deviceTokenRepository");
const collections_1 = require("../../../shared/firestore/collections");
const admin_2 = require("../../../shared/firestore/admin");
const ALERT_COOLDOWN_MS = 24 * 60 * 60 * 1000;
exports.runPriceAlertSweep = (0, scheduler_1.onSchedule)({
    region: env_1.APP_REGION,
    schedule: env_1.PRICE_ALERT_SCHEDULE,
    timeZone: "Asia/Seoul",
    secrets: [env_1.KIS_APP_KEY, env_1.KIS_APP_SECRET],
}, async () => {
    const watchlistSnapshots = await admin_2.db
        .collectionGroup(collections_1.COLLECTIONS.watchlistItems)
        .where("notificationsEnabled", "==", true)
        .get();
    const watchlistItems = watchlistSnapshots.docs
        .map((doc) => {
        const uid = doc.ref.parent.parent?.id;
        if (!uid) {
            return null;
        }
        return {
            uid,
            docPath: doc.ref.path,
            data: doc.data(),
        };
    })
        .filter((item) => item !== null);
    const stockSymbols = Array.from(new Set(watchlistItems
        .map((item) => item.data.stockSymbol)
        .filter((value) => typeof value === "string" && value.length > 0)));
    logger_1.logger.info("runPriceAlertSweep triggered", {
        schedule: env_1.PRICE_ALERT_SCHEDULE,
        watchlistCount: watchlistItems.length,
        uniqueStockSymbols: stockSymbols,
    });
    if (stockSymbols.length === 0) {
        return;
    }
    const quoteEntries = await Promise.all(stockSymbols.map(async (stockSymbol) => {
        const quote = await (0, kisClient_1.fetchDomesticQuotePrice)({
            appKey: env_1.KIS_APP_KEY.value(),
            appSecret: env_1.KIS_APP_SECRET.value(),
            stockSymbol,
        });
        return [stockSymbol, quote];
    }));
    const quotes = new Map(quoteEntries);
    const settingsCache = new Map();
    let processedCount = 0;
    let triggeredCount = 0;
    for (const item of watchlistItems) {
        const quote = quotes.get(item.data.stockSymbol);
        if (!quote) {
            continue;
        }
        const settings = await getUserAlertSettings(item.uid, settingsCache);
        const currentPrice = quote.currentPrice;
        const nextLowest = deriveLowestPrice(item.data.lowestPriceSinceAdded, currentPrice);
        const nextHighest = deriveHighestPrice(item.data.averagePurchasePrice, item.data.highestPriceSinceOwned, currentPrice);
        const evaluation = (0, evaluateAlert_1.evaluateAlert)({
            currentPrice,
            lowestPriceSinceAdded: nextLowest,
            highestPriceSinceOwned: nextHighest,
            averagePurchasePrice: item.data.averagePurchasePrice,
            riseThresholdPercent: settings.riseThresholdPercent,
            dropThresholdPercent: settings.dropThresholdPercent,
        });
        const shouldTriggerRise = evaluation.shouldTriggerRise &&
            canTriggerAgain(item.data.lastRiseAlertTriggeredAt);
        const shouldTriggerDrop = evaluation.shouldTriggerDrop &&
            canTriggerAgain(item.data.lastDropAlertTriggeredAt);
        const batch = admin_2.db.batch();
        applyWatchlistUpdate(batch, item, {
            currentPrice,
            currentPriceAsOf: quote.asOf,
            lowestPriceSinceAdded: nextLowest,
            highestPriceSinceOwned: nextHighest,
            lastRiseAlertTriggeredAt: shouldTriggerRise
                ? quote.asOf
                : item.data.lastRiseAlertTriggeredAt,
            lastDropAlertTriggeredAt: shouldTriggerDrop
                ? quote.asOf
                : item.data.lastDropAlertTriggeredAt,
        });
        if (settings.notificationsEnabled) {
            if (shouldTriggerRise) {
                const eventRef = addAlertEvent(batch, item.uid, {
                    stockSymbol: item.data.stockSymbol,
                    direction: "rise",
                    triggerPrice: currentPrice,
                    referencePrice: nextLowest,
                    thresholdPercent: settings.riseThresholdPercent,
                    triggeredAt: quote.asOf,
                });
                await sendPriceAlertNotification(item.uid, {
                    stockName: item.data.stockName,
                    stockSymbol: item.data.stockSymbol,
                    direction: "rise",
                    triggerPrice: currentPrice,
                    thresholdPercent: settings.riseThresholdPercent,
                    eventRefPath: eventRef.path,
                });
                triggeredCount += 1;
            }
            if (shouldTriggerDrop) {
                const eventRef = addAlertEvent(batch, item.uid, {
                    stockSymbol: item.data.stockSymbol,
                    direction: "drop",
                    triggerPrice: currentPrice,
                    referencePrice: nextHighest,
                    thresholdPercent: settings.dropThresholdPercent,
                    triggeredAt: quote.asOf,
                });
                await sendPriceAlertNotification(item.uid, {
                    stockName: item.data.stockName,
                    stockSymbol: item.data.stockSymbol,
                    direction: "drop",
                    triggerPrice: currentPrice,
                    thresholdPercent: settings.dropThresholdPercent,
                    eventRefPath: eventRef.path,
                });
                triggeredCount += 1;
            }
        }
        await batch.commit();
        processedCount += 1;
    }
    logger_1.logger.info("runPriceAlertSweep completed", {
        processedCount,
        triggeredCount,
        quoteCount: quotes.size,
    });
});
async function getUserAlertSettings(uid, cache) {
    const cached = cache.get(uid);
    if (cached) {
        return cached;
    }
    const snapshot = await (0, collections_1.userAlertSettingsDoc)(uid).get();
    const settings = snapshot.exists
        ? snapshot.data()
        : {
            riseThresholdPercent: userAlertSettings_1.DEFAULT_USER_ALERT_SETTINGS.riseThresholdPercent,
            dropThresholdPercent: userAlertSettings_1.DEFAULT_USER_ALERT_SETTINGS.dropThresholdPercent,
            notificationsEnabled: userAlertSettings_1.DEFAULT_USER_ALERT_SETTINGS.notificationsEnabled,
            updatedAt: new Date().toISOString(),
        };
    cache.set(uid, settings);
    return settings;
}
function deriveLowestPrice(existingLowest, currentPrice) {
    if (existingLowest === null || existingLowest <= 0) {
        return currentPrice;
    }
    return Math.min(existingLowest, currentPrice);
}
function deriveHighestPrice(averagePurchasePrice, existingHighest, currentPrice) {
    if (averagePurchasePrice === null) {
        return existingHighest;
    }
    if (existingHighest === null || existingHighest <= 0) {
        return currentPrice;
    }
    return Math.max(existingHighest, currentPrice);
}
function canTriggerAgain(lastTriggeredAt) {
    if (!lastTriggeredAt) {
        return true;
    }
    const lastTriggeredMs = Date.parse(lastTriggeredAt);
    if (Number.isNaN(lastTriggeredMs)) {
        return true;
    }
    return Date.now() - lastTriggeredMs >= ALERT_COOLDOWN_MS;
}
function applyWatchlistUpdate(batch, item, next) {
    batch.set(admin_2.db.doc(item.docPath), {
        currentPrice: next.currentPrice,
        currentPriceAsOf: next.currentPriceAsOf,
        lowestPriceSinceAdded: next.lowestPriceSinceAdded,
        highestPriceSinceOwned: next.highestPriceSinceOwned,
        lastRiseAlertTriggeredAt: next.lastRiseAlertTriggeredAt,
        lastDropAlertTriggeredAt: next.lastDropAlertTriggeredAt,
    }, { merge: true });
}
function addAlertEvent(batch, uid, input) {
    const docRef = (0, collections_1.alertEventsCollection)(uid).doc();
    batch.set(docRef, {
        stockSymbol: input.stockSymbol,
        direction: input.direction,
        triggerPrice: input.triggerPrice,
        referencePrice: input.referencePrice,
        thresholdPercent: input.thresholdPercent,
        triggeredAt: input.triggeredAt,
        sent: false,
        createdAt: firestore_1.FieldValue.serverTimestamp(),
    });
    return docRef;
}
async function sendPriceAlertNotification(uid, input) {
    const deviceTokens = await (0, deviceTokenRepository_1.listDeviceTokens)(uid);
    const tokens = deviceTokens
        .map((item) => item.token.trim())
        .filter((token) => token.length > 0);
    if (tokens.length === 0) {
        return;
    }
    const directionText = input.direction === "rise" ? "상승" : "하락";
    const response = await admin_1.messaging.sendEachForMulticast({
        tokens,
        notification: {
            title: `${input.stockName} ${directionText} 알림`,
            body: `${input.stockName}(${input.stockSymbol}) ` +
                `${formatPrice(input.triggerPrice)} / 기준 ${input.thresholdPercent.toFixed(0)}% ${directionText}`,
        },
        data: {
            stockSymbol: input.stockSymbol,
            direction: input.direction,
            eventRefPath: input.eventRefPath,
        },
    });
    if (response.successCount > 0) {
        await admin_2.db.doc(input.eventRefPath).set({ sent: true }, { merge: true });
    }
    if (response.failureCount > 0) {
        logger_1.logger.warn("sendPriceAlertNotification partial failure", {
            uid,
            stockSymbol: input.stockSymbol,
            successCount: response.successCount,
            failureCount: response.failureCount,
        });
    }
}
function formatPrice(value) {
    return `${Math.round(value).toLocaleString("ko-KR")}원`;
}
