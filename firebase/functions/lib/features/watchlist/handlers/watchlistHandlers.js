"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateCurrentUserAlertSettings = exports.registerCurrentDeviceToken = exports.getCurrentUserAlertSettings = exports.deleteCurrentUserWatchlistItem = exports.upsertCurrentUserWatchlistItem = exports.listCurrentUserWatchlistWithQuotes = exports.listCurrentUserWatchlist = exports.ensureCurrentUserProfile = void 0;
const https_1 = require("firebase-functions/v2/https");
const env_1 = require("../../../config/env");
const logger_1 = require("../../../core/logger/logger");
const userProfileRepository_1 = require("../data/userProfileRepository");
const deviceTokenRepository_1 = require("../data/deviceTokenRepository");
const watchlistRepository_1 = require("../data/watchlistRepository");
const quoteCacheRepository_1 = require("../../quotes/data/quoteCacheRepository");
const userAlertSettingsRepository_1 = require("../data/userAlertSettingsRepository");
function requireUid(uid) {
    if (!uid) {
        throw new https_1.HttpsError("unauthenticated", "Authentication is required.");
    }
    return uid;
}
exports.ensureCurrentUserProfile = (0, https_1.onCall)({ region: env_1.APP_REGION }, async (request) => {
    try {
        return await (0, userProfileRepository_1.ensureUserProfile)(request);
    }
    catch (error) {
        logger_1.logger.error("ensureCurrentUserProfile failed", {
            error: error instanceof Error ? error.message : "unknown",
        });
        throw new https_1.HttpsError("internal", "Failed to ensure user profile.");
    }
});
exports.listCurrentUserWatchlist = (0, https_1.onCall)({ region: env_1.APP_REGION }, async (request) => {
    const uid = requireUid(request.auth?.uid);
    return (0, watchlistRepository_1.listWatchlistItems)(uid);
});
exports.listCurrentUserWatchlistWithQuotes = (0, https_1.onCall)({ region: env_1.APP_REGION }, async (request) => {
    try {
        const uid = requireUid(request.auth?.uid);
        const items = await (0, watchlistRepository_1.listWatchlistItems)(uid);
        const quoteCache = await (0, quoteCacheRepository_1.listQuoteCacheBySymbols)(items.map((item) => item.stockSymbol));
        return items.map((item) => {
            const cachedQuote = quoteCache.get(item.stockSymbol);
            if (!cachedQuote) {
                return item;
            }
            return {
                ...item,
                currentPrice: cachedQuote.currentPrice,
                currentPriceAsOf: cachedQuote.currentPriceAsOf,
                currentDayHighPrice: cachedQuote.currentDayHighPrice,
                currentDayLowPrice: cachedQuote.currentDayLowPrice,
                per: cachedQuote.per,
                pbr: cachedQuote.pbr,
                marketCap: cachedQuote.marketCap,
                volume: cachedQuote.volume,
            };
        });
    }
    catch (error) {
        logger_1.logger.error("listCurrentUserWatchlistWithQuotes failed", {
            error: error instanceof Error ? error.message : "unknown",
        });
        throw error;
    }
});
exports.upsertCurrentUserWatchlistItem = (0, https_1.onCall)({ region: env_1.APP_REGION }, async (request) => {
    try {
        const uid = requireUid(request.auth?.uid);
        const { stockSymbol, stockName } = request.data;
        if (!stockSymbol?.trim() || !stockName?.trim()) {
            throw new https_1.HttpsError("invalid-argument", "stockSymbol and stockName are required.");
        }
        return (0, watchlistRepository_1.upsertWatchlistItem)(uid, {
            stockSymbol: stockSymbol.trim(),
            stockName: stockName.trim(),
            market: request.data.market?.trim(),
            averagePurchasePrice: request.data.averagePurchasePrice ?? null,
            notificationsEnabled: request.data.notificationsEnabled,
        });
    }
    catch (error) {
        logger_1.logger.error("upsertCurrentUserWatchlistItem failed", {
            error: error instanceof Error ? error.message : "unknown",
        });
        throw error;
    }
});
exports.deleteCurrentUserWatchlistItem = (0, https_1.onCall)({ region: env_1.APP_REGION }, async (request) => {
    const uid = requireUid(request.auth?.uid);
    const stockSymbol = request.data.stockSymbol?.trim();
    if (!stockSymbol) {
        throw new https_1.HttpsError("invalid-argument", "stockSymbol is required.");
    }
    await (0, watchlistRepository_1.deleteWatchlistItem)(uid, stockSymbol);
    return { success: true };
});
exports.getCurrentUserAlertSettings = (0, https_1.onCall)({ region: env_1.APP_REGION }, async (request) => {
    const uid = requireUid(request.auth?.uid);
    return (0, userAlertSettingsRepository_1.getUserAlertSettings)(uid);
});
exports.registerCurrentDeviceToken = (0, https_1.onCall)({ region: env_1.APP_REGION }, async (request) => {
    const uid = requireUid(request.auth?.uid);
    const token = request.data.token?.trim();
    const platform = request.data.platform?.trim();
    if (!token || !platform) {
        throw new https_1.HttpsError("invalid-argument", "token and platform are required.");
    }
    return (0, deviceTokenRepository_1.upsertDeviceToken)(uid, {
        token,
        platform,
    });
});
exports.updateCurrentUserAlertSettings = (0, https_1.onCall)({ region: env_1.APP_REGION }, async (request) => {
    const uid = requireUid(request.auth?.uid);
    const input = request.data;
    if (input.riseThresholdPercent !== undefined &&
        input.riseThresholdPercent < 0) {
        throw new https_1.HttpsError("invalid-argument", "riseThresholdPercent must be >= 0.");
    }
    if (input.dropThresholdPercent !== undefined &&
        input.dropThresholdPercent < 0) {
        throw new https_1.HttpsError("invalid-argument", "dropThresholdPercent must be >= 0.");
    }
    return (0, userAlertSettingsRepository_1.updateUserAlertSettings)(uid, input);
});
