"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getCachedNews = getCachedNews;
exports.saveCachedNews = saveCachedNews;
exports.buildCachedNewsPayload = buildCachedNewsPayload;
exports.normalizeCachedNewsPayload = normalizeCachedNewsPayload;
const firestore_1 = require("firebase-admin/firestore");
const env_1 = require("../../../config/env");
const date_1 = require("../../../core/utils/date");
const admin_1 = require("../../../shared/firestore/admin");
const COLLECTION = "news_cache";
async function getCachedNews(market, stockSymbol) {
    const snapshot = await admin_1.db.collection(COLLECTION).doc(`${market}_${stockSymbol}`).get();
    if (!snapshot.exists) {
        return null;
    }
    const data = snapshot.data();
    if (!data) {
        return null;
    }
    if ((0, date_1.isExpired)(new Date(data.expiresAt))) {
        return null;
    }
    return normalizeCachedNewsPayload(data, market, stockSymbol);
}
async function saveCachedNews(payload) {
    await admin_1.db.collection(COLLECTION).doc(`${payload.market}_${payload.stockSymbol}`).set({
        ...payload,
        cachedAt: firestore_1.Timestamp.now().toDate().toISOString(),
    }, { merge: true });
}
function buildCachedNewsPayload(input) {
    const now = input.now ?? new Date();
    return {
        stockSymbol: input.stockSymbol,
        stockName: input.stockName,
        market: input.market,
        query: input.query,
        articles: input.articles,
        fetchedAt: now.toISOString(),
        expiresAt: (0, date_1.addMinutes)(now, env_1.NEWS_CACHE_TTL_MINUTES).toISOString(),
        source: input.source,
    };
}
function normalizeCachedNewsPayload(value, marketFallback, stockSymbolFallback) {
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
            : marketFallback,
        query: typeof data.query === "string" && data.query.trim().length > 0
            ? data.query.trim()
            : "",
        articles: Array.isArray(data.articles) ? data.articles : [],
        fetchedAt: typeof data.fetchedAt === "string" && data.fetchedAt.trim().length > 0
            ? data.fetchedAt
            : new Date().toISOString(),
        expiresAt: typeof data.expiresAt === "string" && data.expiresAt.trim().length > 0
            ? data.expiresAt
            : new Date().toISOString(),
        source: typeof data.source === "string" && data.source.trim().length > 0
            ? data.source
            : "unknown",
    };
}
