import { db } from "./admin";

export const COLLECTIONS = {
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
} as const;

export function userDoc(uid: string) {
  return db.collection(COLLECTIONS.users).doc(uid);
}

export function watchlistDoc(uid: string, stockSymbol: string) {
  return db
    .collection(COLLECTIONS.watchlists)
    .doc(uid)
    .collection(COLLECTIONS.watchlistItems)
    .doc(stockSymbol);
}

export function watchlistCollection(uid: string) {
  return db
    .collection(COLLECTIONS.watchlists)
    .doc(uid)
    .collection(COLLECTIONS.watchlistItems);
}

export function userAlertSettingsDoc(uid: string) {
  return db.collection(COLLECTIONS.userAlertSettings).doc(uid);
}

export function quoteCacheDoc(stockSymbol: string) {
  return db.collection(COLLECTIONS.quoteCache).doc(stockSymbol);
}

export function trackedSymbolDoc(stockSymbol: string) {
  return db.collection(COLLECTIONS.trackedSymbols).doc(stockSymbol);
}

export function trackedSymbolsCollection() {
  return db.collection(COLLECTIONS.trackedSymbols);
}

export function alertSubscribersCollection(stockSymbol: string) {
  return trackedSymbolDoc(stockSymbol).collection(COLLECTIONS.alertSubscribers);
}

export function alertSubscriberDoc(stockSymbol: string, uid: string) {
  return alertSubscribersCollection(stockSymbol).doc(uid);
}

export function alertEventsCollection(uid: string) {
  return db
    .collection(COLLECTIONS.alertEvents)
    .doc(uid)
    .collection("events");
}

export function deviceTokensCollection(uid: string) {
  return db
    .collection(COLLECTIONS.deviceTokens)
    .doc(uid)
    .collection(COLLECTIONS.deviceTokenItems);
}

export function deviceTokenDoc(uid: string, token: string) {
  return deviceTokensCollection(uid).doc(encodeTokenDocId(token));
}

export function kisAccessTokenDoc(appKeyHash: string) {
  return db.collection(COLLECTIONS.kisAccessTokens).doc(appKeyHash);
}

export function stockAnalysisSnapshotDoc(market: string, stockSymbol: string) {
  return db
    .collection(COLLECTIONS.stockAnalysisSnapshots)
    .doc(`${market}_${stockSymbol}`);
}

export function currentStockRecommendationsDoc() {
  return db.collection(COLLECTIONS.stockRecommendations).doc("current");
}

export function currentStockRecommendationsItemsCollection() {
  return currentStockRecommendationsDoc().collection(
    COLLECTIONS.stockRecommendationItems,
  );
}

function encodeTokenDocId(token: string): string {
  return Buffer.from(token, "utf8").toString("base64url");
}
