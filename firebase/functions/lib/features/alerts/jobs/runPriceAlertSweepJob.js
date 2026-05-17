"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.runPriceAlertSweep = void 0;
exports.runPriceAlertSweepJob = runPriceAlertSweepJob;
const firestore_1 = require("firebase-admin/firestore");
const scheduler_1 = require("firebase-functions/v2/scheduler");
const env_1 = require("../../../config/env");
const kisClient_1 = require("../../../clients/kis/kisClient");
const logger_1 = require("../../../core/logger/logger");
const date_1 = require("../../../core/utils/date");
const admin_1 = require("../../../shared/firestore/admin");
const evaluateAlert_1 = require("../domain/evaluateAlert");
const userAlertSettings_1 = require("../../../shared/dto/userAlertSettings");
const deviceTokenRepository_1 = require("../../watchlist/data/deviceTokenRepository");
const alertSubscriptionRepository_1 = require("../data/alertSubscriptionRepository");
const quoteCacheRepository_1 = require("../../quotes/data/quoteCacheRepository");
const collections_1 = require("../../../shared/firestore/collections");
const admin_2 = require("../../../shared/firestore/admin");
const priceAlertSweepLogic_1 = require("./priceAlertSweepLogic");
exports.runPriceAlertSweep = (0, scheduler_1.onSchedule)({
    region: env_1.APP_REGION,
    schedule: env_1.PRICE_ALERT_SCHEDULE,
    timeZone: "Asia/Seoul",
    secrets: [env_1.KIS_APP_KEY, env_1.KIS_APP_SECRET],
}, async () => {
    await runPriceAlertSweepJob({
        persist: true,
        sendNotifications: true,
    });
});
async function runPriceAlertSweepJob(options) {
    const { persist, sendNotifications } = options;
    const sessionState = (0, date_1.getDomesticTradingSessionState)();
    logger_1.logger.info("runPriceAlertSweep starting", {
        schedule: env_1.PRICE_ALERT_SCHEDULE,
        persist,
        sendNotifications,
        sessionState,
    });
    if (!sessionState.active) {
        logger_1.logger.info("runPriceAlertSweep skipped outside domestic trading session", {
            schedule: env_1.PRICE_ALERT_SCHEDULE,
            persist,
            sendNotifications,
            sessionState,
        });
        return {
            watchlistCount: 0,
            quoteCount: 0,
            processedCount: 0,
            triggeredCount: 0,
        };
    }
    await (0, alertSubscriptionRepository_1.ensureAlertTrackingIndexes)();
    const trackedSymbols = await (0, alertSubscriptionRepository_1.listTrackedSymbols)();
    const stockSymbols = trackedSymbols
        .map((item) => item.stockSymbol)
        .filter((value) => typeof value === "string" && value.length > 0);
    logger_1.logger.info("runPriceAlertSweep triggered", {
        schedule: env_1.PRICE_ALERT_SCHEDULE,
        watchlistCount: trackedSymbols.reduce((count, item) => count + item.alertSubscriberCount, 0),
        uniqueStockSymbols: stockSymbols,
    });
    if (stockSymbols.length === 0) {
        return {
            watchlistCount: trackedSymbols.reduce((count, item) => count + item.alertSubscriberCount, 0),
            quoteCount: 0,
            processedCount: 0,
            triggeredCount: 0,
        };
    }
    const previousQuoteCache = await (0, quoteCacheRepository_1.listQuoteCacheBySymbols)(stockSymbols);
    const { quotes, errors: quoteErrors } = await fetchQuotesBySymbol(stockSymbols);
    if (persist) {
        await (0, quoteCacheRepository_1.upsertQuoteCacheItems)(quotes);
    }
    const settingsCache = new Map();
    const changedSymbols = stockSymbols.filter((stockSymbol) => (0, priceAlertSweepLogic_1.hasMeaningfulQuoteChange)(previousQuoteCache.get(stockSymbol), quotes.get(stockSymbol)));
    let processedCount = 0;
    let triggeredCount = 0;
    for (const stockSymbol of changedSymbols) {
        const quote = quotes.get(stockSymbol);
        if (!quote) {
            logger_1.logger.warn("runPriceAlertSweep skipped item without quote", {
                stockSymbol,
                error: quoteErrors.get(stockSymbol) ?? "unknown",
            });
            continue;
        }
        const watchlistItems = (await (0, alertSubscriptionRepository_1.listAlertSubscriptionsBySymbol)(stockSymbol)).map((item) => ({
            uid: item.uid,
            data: item,
        }));
        for (const item of watchlistItems) {
            const settings = await getUserAlertSettings(item.uid, settingsCache);
            const currentPrice = quote.currentPrice;
            const nextLowest = (0, priceAlertSweepLogic_1.deriveLowestPrice)(item.data.lowestPriceSinceAdded, currentPrice);
            const nextHighest = (0, priceAlertSweepLogic_1.deriveHighestPrice)(item.data.averagePurchasePrice, item.data.highestPriceSinceOwned, currentPrice);
            const evaluation = (0, evaluateAlert_1.evaluateAlert)({
                currentPrice,
                lowestPriceSinceAdded: nextLowest,
                highestPriceSinceOwned: nextHighest,
                averagePurchasePrice: item.data.averagePurchasePrice,
                riseThresholdPercent: settings.riseThresholdPercent,
                dropThresholdPercent: settings.dropThresholdPercent,
            });
            const shouldTriggerRise = evaluation.shouldTriggerRise &&
                (0, priceAlertSweepLogic_1.canTriggerRiseAgain)(item.data.lastRiseAlertTriggeredAt, item.data.lastRiseAlertReferencePrice, nextLowest);
            const dropAlertContext = (0, priceAlertSweepLogic_1.getDropAlertContext)({
                currentPrice,
                highestPriceSinceOwned: nextHighest,
                lastDropAlertReferencePrice: item.data.lastDropAlertReferencePrice,
                dropThresholdPercent: settings.dropThresholdPercent,
            });
            const shouldTriggerDrop = evaluation.shouldTriggerDrop &&
                dropAlertContext.shouldTrigger;
            const nextWatchlistState = (0, priceAlertSweepLogic_1.nextAlertState)({
                item: item.data,
                quote,
                shouldTriggerRise,
                shouldTriggerDrop,
                dropAlertContext,
                nextLowest,
                nextHighest,
            });
            const shouldPersistWatchlistUpdate = hasWatchlistTrackingChanges(item.data, nextWatchlistState);
            const batch = admin_2.db.batch();
            if (shouldPersistWatchlistUpdate) {
                applyWatchlistUpdate(batch, item, nextWatchlistState);
            }
            const pendingNotifications = [];
            if (settings.notificationsEnabled && sendNotifications) {
                if (shouldTriggerRise) {
                    const eventRef = addAlertEvent(batch, item.uid, {
                        stockSymbol: item.data.stockSymbol,
                        direction: "rise",
                        triggerPrice: currentPrice,
                        referencePrice: nextLowest,
                        thresholdPercent: settings.riseThresholdPercent,
                        triggeredAt: quote.asOf,
                    });
                    pendingNotifications.push(sendPriceAlertNotification(item.uid, {
                        stockName: item.data.stockName,
                        stockSymbol: item.data.stockSymbol,
                        direction: "rise",
                        triggerPrice: currentPrice,
                        referencePrice: nextLowest,
                        isAdditional: false,
                        thresholdPercent: settings.riseThresholdPercent,
                        eventRefPath: eventRef.path,
                    }));
                    triggeredCount += 1;
                }
                if (shouldTriggerDrop) {
                    const eventRef = addAlertEvent(batch, item.uid, {
                        stockSymbol: item.data.stockSymbol,
                        direction: "drop",
                        triggerPrice: currentPrice,
                        referencePrice: dropAlertContext.referencePrice,
                        thresholdPercent: settings.dropThresholdPercent,
                        triggeredAt: quote.asOf,
                    });
                    pendingNotifications.push(sendPriceAlertNotification(item.uid, {
                        stockName: item.data.stockName,
                        stockSymbol: item.data.stockSymbol,
                        direction: "drop",
                        triggerPrice: currentPrice,
                        referencePrice: dropAlertContext.referencePrice,
                        isAdditional: dropAlertContext.isAdditional,
                        thresholdPercent: settings.dropThresholdPercent,
                        eventRefPath: eventRef.path,
                    }));
                    triggeredCount += 1;
                }
            }
            const shouldCommitBatch = persist &&
                (shouldPersistWatchlistUpdate || pendingNotifications.length > 0);
            if (shouldCommitBatch) {
                await batch.commit();
            }
            if (shouldCommitBatch && pendingNotifications.length > 0) {
                await Promise.allSettled(pendingNotifications);
            }
            processedCount += 1;
        }
    }
    logger_1.logger.info("runPriceAlertSweep completed", {
        processedCount,
        triggeredCount,
        quoteCount: quotes.size,
        persist,
        sendNotifications,
    });
    return {
        watchlistCount: trackedSymbols.reduce((count, item) => count + item.alertSubscriberCount, 0),
        quoteCount: quotes.size,
        processedCount,
        triggeredCount,
    };
}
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
async function fetchQuotesBySymbol(stockSymbols) {
    const errors = new Map();
    const quoteEntries = [];
    for (const stockSymbol of stockSymbols) {
        try {
            const quote = await (0, kisClient_1.fetchDomesticQuotePrice)({
                appKey: env_1.KIS_APP_KEY.value(),
                appSecret: env_1.KIS_APP_SECRET.value(),
                stockSymbol,
            });
            quoteEntries.push([stockSymbol, quote]);
        }
        catch (error) {
            const message = error instanceof Error ? error.message : "unknown";
            errors.set(stockSymbol, message);
            logger_1.logger.warn("runPriceAlertSweep quote fetch failed", {
                stockSymbol,
                error: message,
            });
            quoteEntries.push(null);
        }
    }
    return {
        quotes: new Map(quoteEntries.filter((entry) => entry !== null)),
        errors,
    };
}
function applyWatchlistUpdate(batch, item, next) {
    batch.set(admin_2.db.doc(`watchlists/${item.uid}/items/${item.data.stockSymbol}`), {
        lowestPriceSinceAdded: next.lowestPriceSinceAdded,
        highestPriceSinceOwned: next.highestPriceSinceOwned,
        lastRiseAlertTriggeredAt: next.lastRiseAlertTriggeredAt,
        lastRiseAlertReferencePrice: next.lastRiseAlertReferencePrice,
        lastDropAlertTriggeredAt: next.lastDropAlertTriggeredAt,
        lastDropAlertReferencePrice: next.lastDropAlertReferencePrice,
    }, { merge: true });
    batch.set((0, collections_1.alertSubscriberDoc)(item.data.stockSymbol, item.uid), {
        uid: item.uid,
        stockSymbol: item.data.stockSymbol,
        stockName: item.data.stockName,
        averagePurchasePrice: item.data.averagePurchasePrice,
        lowestPriceSinceAdded: next.lowestPriceSinceAdded,
        highestPriceSinceOwned: next.highestPriceSinceOwned,
        lastRiseAlertTriggeredAt: next.lastRiseAlertTriggeredAt,
        lastRiseAlertReferencePrice: next.lastRiseAlertReferencePrice,
        lastDropAlertTriggeredAt: next.lastDropAlertTriggeredAt,
        lastDropAlertReferencePrice: next.lastDropAlertReferencePrice,
        updatedAt: new Date().toISOString(),
    }, { merge: true });
}
function hasWatchlistTrackingChanges(current, next) {
    return (current.lowestPriceSinceAdded !== next.lowestPriceSinceAdded ||
        current.highestPriceSinceOwned !== next.highestPriceSinceOwned ||
        current.lastRiseAlertTriggeredAt !== next.lastRiseAlertTriggeredAt ||
        current.lastRiseAlertReferencePrice !== next.lastRiseAlertReferencePrice ||
        current.lastDropAlertTriggeredAt !== next.lastDropAlertTriggeredAt ||
        current.lastDropAlertReferencePrice !== next.lastDropAlertReferencePrice);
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
    const directionText = input.direction === "rise"
        ? "상승"
        : input.isAdditional
            ? "추가 하락"
            : "하락";
    const title = `${input.stockName} ${directionText} 알림`;
    const body = (0, priceAlertSweepLogic_1.buildPriceAlertNotificationBody)(input);
    const response = await admin_1.messaging.sendEachForMulticast({
        tokens,
        notification: {
            title,
            body,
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
