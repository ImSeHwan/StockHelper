"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getCachedNews = getCachedNews;
exports.saveCachedNews = saveCachedNews;
exports.buildCachedNewsPayload = buildCachedNewsPayload;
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
    return data;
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
