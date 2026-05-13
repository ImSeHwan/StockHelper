"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listQuoteCacheBySymbols = listQuoteCacheBySymbols;
exports.upsertQuoteCacheItems = upsertQuoteCacheItems;
const admin_1 = require("../../../shared/firestore/admin");
const collections_1 = require("../../../shared/firestore/collections");
async function listQuoteCacheBySymbols(stockSymbols) {
    const uniqueSymbols = Array.from(new Set(stockSymbols
        .map((stockSymbol) => stockSymbol.trim())
        .filter((stockSymbol) => stockSymbol.length > 0)));
    if (uniqueSymbols.length === 0) {
        return new Map();
    }
    const snapshots = await admin_1.db.getAll(...uniqueSymbols.map((stockSymbol) => (0, collections_1.quoteCacheDoc)(stockSymbol)));
    const entries = snapshots
        .filter((snapshot) => snapshot.exists)
        .map((snapshot) => {
        const data = snapshot.data();
        return [snapshot.id, data];
    });
    return new Map(entries);
}
async function upsertQuoteCacheItems(quotes) {
    if (quotes.size === 0) {
        return;
    }
    const batches = [];
    let batch = admin_1.db.batch();
    let operationCount = 0;
    const now = new Date().toISOString();
    for (const [stockSymbol, quote] of quotes.entries()) {
        batch.set((0, collections_1.quoteCacheDoc)(stockSymbol), {
            stockSymbol,
            currentPrice: quote.currentPrice,
            currentPriceAsOf: quote.asOf,
            currentDayHighPrice: quote.highPrice,
            currentDayLowPrice: quote.lowPrice,
            per: quote.per,
            pbr: quote.pbr,
            marketCap: quote.marketCap,
            volume: quote.volume,
            updatedAt: now,
        }, { merge: true });
        operationCount += 1;
        if (operationCount === 450) {
            batches.push(batch.commit());
            batch = admin_1.db.batch();
            operationCount = 0;
        }
    }
    if (operationCount > 0) {
        batches.push(batch.commit());
    }
    await Promise.all(batches);
}
