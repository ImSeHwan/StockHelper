import { db } from "./admin";

export const COLLECTIONS = {
  users: "users",
  watchlists: "watchlists",
  watchlistItems: "items",
  userAlertSettings: "user_alert_settings",
  newsCache: "news_cache",
  alertEvents: "alert_events",
  deviceTokens: "device_tokens",
  deviceTokenItems: "tokens",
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

