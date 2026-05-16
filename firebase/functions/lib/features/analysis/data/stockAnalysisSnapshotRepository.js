"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getStockAnalysisSnapshot = getStockAnalysisSnapshot;
exports.saveStockAnalysisSnapshot = saveStockAnalysisSnapshot;
exports.listStockAnalysisSnapshotsBySymbols = listStockAnalysisSnapshotsBySymbols;
const admin_1 = require("../../../shared/firestore/admin");
const collections_1 = require("../../../shared/firestore/collections");
async function getStockAnalysisSnapshot(market, stockSymbol) {
    const snapshot = await (0, collections_1.stockAnalysisSnapshotDoc)(market, stockSymbol).get();
    if (!snapshot.exists) {
        return null;
    }
    return snapshot.data();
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
        .map((snapshot) => [snapshot.id.split("_").slice(1).join("_"), snapshot.data()]);
    return new Map(entries);
}
