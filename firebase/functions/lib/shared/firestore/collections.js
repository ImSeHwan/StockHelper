"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.COLLECTIONS = void 0;
exports.userDoc = userDoc;
exports.watchlistDoc = watchlistDoc;
exports.watchlistCollection = watchlistCollection;
exports.userAlertSettingsDoc = userAlertSettingsDoc;
exports.quoteCacheDoc = quoteCacheDoc;
exports.trackedSymbolDoc = trackedSymbolDoc;
exports.trackedSymbolsCollection = trackedSymbolsCollection;
exports.alertSubscribersCollection = alertSubscribersCollection;
exports.alertSubscriberDoc = alertSubscriberDoc;
exports.alertEventsCollection = alertEventsCollection;
exports.deviceTokensCollection = deviceTokensCollection;
exports.deviceTokenDoc = deviceTokenDoc;
exports.kisAccessTokenDoc = kisAccessTokenDoc;
exports.stockAnalysisSnapshotDoc = stockAnalysisSnapshotDoc;
exports.currentStockRecommendationsDoc = currentStockRecommendationsDoc;
exports.currentStockRecommendationsItemsCollection = currentStockRecommendationsItemsCollection;
const admin_1 = require("./admin");
exports.COLLECTIONS = {
    users: "users",
    watchlists: "watchlists",
    watchlistItems: "items",
    userAlertSettings: "user_alert_settings",
    newsCache: "news_cache",
    quoteCache: "quote_cache",
    trackedSymbols: "tracked_symbols",
    alertSubscribers: "alert_subscribers",
    alertEvents: "alert_events",
    deviceTokens: "device_tokens",
    deviceTokenItems: "tokens",
    kisAccessTokens: "kis_access_tokens",
    stockAnalysisSnapshots: "stock_analysis_snapshots",
    stockRecommendations: "stock_recommendations",
    stockRecommendationItems: "items",
};
function userDoc(uid) {
    return admin_1.db.collection(exports.COLLECTIONS.users).doc(uid);
}
function watchlistDoc(uid, stockSymbol) {
    return admin_1.db
        .collection(exports.COLLECTIONS.watchlists)
        .doc(uid)
        .collection(exports.COLLECTIONS.watchlistItems)
        .doc(stockSymbol);
}
function watchlistCollection(uid) {
    return admin_1.db
        .collection(exports.COLLECTIONS.watchlists)
        .doc(uid)
        .collection(exports.COLLECTIONS.watchlistItems);
}
function userAlertSettingsDoc(uid) {
    return admin_1.db.collection(exports.COLLECTIONS.userAlertSettings).doc(uid);
}
function quoteCacheDoc(stockSymbol) {
    return admin_1.db.collection(exports.COLLECTIONS.quoteCache).doc(stockSymbol);
}
function trackedSymbolDoc(stockSymbol) {
    return admin_1.db.collection(exports.COLLECTIONS.trackedSymbols).doc(stockSymbol);
}
function trackedSymbolsCollection() {
    return admin_1.db.collection(exports.COLLECTIONS.trackedSymbols);
}
function alertSubscribersCollection(stockSymbol) {
    return trackedSymbolDoc(stockSymbol).collection(exports.COLLECTIONS.alertSubscribers);
}
function alertSubscriberDoc(stockSymbol, uid) {
    return alertSubscribersCollection(stockSymbol).doc(uid);
}
function alertEventsCollection(uid) {
    return admin_1.db
        .collection(exports.COLLECTIONS.alertEvents)
        .doc(uid)
        .collection("events");
}
function deviceTokensCollection(uid) {
    return admin_1.db
        .collection(exports.COLLECTIONS.deviceTokens)
        .doc(uid)
        .collection(exports.COLLECTIONS.deviceTokenItems);
}
function deviceTokenDoc(uid, token) {
    return deviceTokensCollection(uid).doc(encodeTokenDocId(token));
}
function kisAccessTokenDoc(appKeyHash) {
    return admin_1.db.collection(exports.COLLECTIONS.kisAccessTokens).doc(appKeyHash);
}
function stockAnalysisSnapshotDoc(market, stockSymbol) {
    return admin_1.db
        .collection(exports.COLLECTIONS.stockAnalysisSnapshots)
        .doc(`${market}_${stockSymbol}`);
}
function currentStockRecommendationsDoc() {
    return admin_1.db.collection(exports.COLLECTIONS.stockRecommendations).doc("current");
}
function currentStockRecommendationsItemsCollection() {
    return currentStockRecommendationsDoc().collection(exports.COLLECTIONS.stockRecommendationItems);
}
function encodeTokenDocId(token) {
    return Buffer.from(token, "utf8").toString("base64url");
}
