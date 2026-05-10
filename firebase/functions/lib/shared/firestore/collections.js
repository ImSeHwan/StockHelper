"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.COLLECTIONS = void 0;
exports.userDoc = userDoc;
exports.watchlistDoc = watchlistDoc;
exports.watchlistCollection = watchlistCollection;
exports.userAlertSettingsDoc = userAlertSettingsDoc;
const admin_1 = require("./admin");
exports.COLLECTIONS = {
    users: "users",
    watchlists: "watchlists",
    watchlistItems: "items",
    userAlertSettings: "user_alert_settings",
    newsCache: "news_cache",
    alertEvents: "alert_events",
    deviceTokens: "device_tokens",
    deviceTokenItems: "tokens",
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
