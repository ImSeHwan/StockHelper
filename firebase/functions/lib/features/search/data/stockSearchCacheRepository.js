"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.normalizeSearchQuery = normalizeSearchQuery;
exports.getCachedSearchResult = getCachedSearchResult;
exports.saveSearchResult = saveSearchResult;
const firestore_1 = require("firebase-admin/firestore");
const admin_1 = require("../../../shared/firestore/admin");
const COLLECTION = "stock_search_cache";
const TTL_MINUTES = 10;
function normalizeSearchQuery(query) {
    return query.trim().replaceAll(/\s+/g, " ").toLowerCase();
}
async function getCachedSearchResult(normalizedQuery) {
    const snapshot = await admin_1.db.collection(COLLECTION).doc(normalizedQuery).get();
    if (!snapshot.exists) {
        return null;
    }
    const data = snapshot.data();
    if (!data) {
        return null;
    }
    if (data.expiresAt.toMillis() <= Date.now()) {
        return null;
    }
    if (!Array.isArray(data.items) || data.items.length === 0) {
        return null;
    }
    return {
        query: data.query,
        items: data.items,
        cacheHit: true,
    };
}
async function saveSearchResult(query, normalizedQuery, items) {
    if (items.length === 0) {
        return {
            query,
            items,
            cacheHit: false,
        };
    }
    const fetchedAt = firestore_1.Timestamp.now();
    const expiresAt = firestore_1.Timestamp.fromMillis(fetchedAt.toMillis() + TTL_MINUTES * 60 * 1000);
    await admin_1.db.collection(COLLECTION).doc(normalizedQuery).set({
        query,
        normalizedQuery,
        items,
        fetchedAt,
        expiresAt,
    });
    return {
        query,
        items,
        cacheHit: false,
    };
}
