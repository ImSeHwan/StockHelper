"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getStockAnalysisSnapshot = getStockAnalysisSnapshot;
exports.saveStockAnalysisSnapshot = saveStockAnalysisSnapshot;
exports.listStockAnalysisSnapshotsBySymbols = listStockAnalysisSnapshotsBySymbols;
exports.normalizeStockAnalysisSnapshot = normalizeStockAnalysisSnapshot;
const admin_1 = require("../../../shared/firestore/admin");
const collections_1 = require("../../../shared/firestore/collections");
async function getStockAnalysisSnapshot(market, stockSymbol) {
    const snapshot = await (0, collections_1.stockAnalysisSnapshotDoc)(market, stockSymbol).get();
    if (!snapshot.exists) {
        return null;
    }
    return normalizeStockAnalysisSnapshot(snapshot.data(), market, stockSymbol);
}
async function saveStockAnalysisSnapshot(snapshot) {
    await (0, collections_1.stockAnalysisSnapshotDoc)(snapshot.market, snapshot.stockSymbol).set(snapshot, {
        merge: true,
    });
}
async function listStockAnalysisSnapshotsBySymbols(market, stockSymbols) {
    const uniqueSymbols = Array.from(new Set(stockSymbols
        .map((stockSymbol) => stockSymbol.trim())
        .filter((stockSymbol) => stockSymbol.length > 0)));
    if (uniqueSymbols.length === 0) {
        return new Map();
    }
    const snapshots = await admin_1.db.getAll(...uniqueSymbols.map((stockSymbol) => (0, collections_1.stockAnalysisSnapshotDoc)(market, stockSymbol)));
    const entries = snapshots
        .filter((snapshot) => snapshot.exists)
        .map((snapshot) => [
        snapshot.id.split("_").slice(1).join("_"),
        normalizeStockAnalysisSnapshot(snapshot.data(), market, snapshot.id.split("_").slice(1).join("_")),
    ]);
    return new Map(entries);
}
function normalizeStockAnalysisSnapshot(value, marketFallback, stockSymbolFallback) {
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
        fetchedAt: typeof data.fetchedAt === "string" && data.fetchedAt.trim().length > 0
            ? data.fetchedAt
            : new Date().toISOString(),
        updatedAt: typeof data.updatedAt === "string" && data.updatedAt.trim().length > 0
            ? data.updatedAt
            : new Date().toISOString(),
        supplyTrend: {
            investorTradeByStockDaily: data.supplyTrend?.investorTradeByStockDaily ?? null,
            foreignBrokerPurchaseTrend: data.supplyTrend?.foreignBrokerPurchaseTrend ?? null,
        },
        programTrade: {
            programTradeByStock: data.programTrade?.programTradeByStock ?? null,
            programTradeByStockDaily: data.programTrade?.programTradeByStockDaily ?? null,
        },
    };
}
