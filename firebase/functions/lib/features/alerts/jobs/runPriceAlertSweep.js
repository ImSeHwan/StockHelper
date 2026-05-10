"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.runPriceAlertSweep = void 0;
const scheduler_1 = require("firebase-functions/v2/scheduler");
const env_1 = require("../../../config/env");
const logger_1 = require("../../../core/logger/logger");
const collections_1 = require("../../../shared/firestore/collections");
const admin_1 = require("../../../shared/firestore/admin");
exports.runPriceAlertSweep = (0, scheduler_1.onSchedule)({
    region: env_1.APP_REGION,
    schedule: env_1.PRICE_ALERT_SCHEDULE,
    timeZone: "Asia/Seoul",
    secrets: [env_1.KIS_APP_KEY, env_1.KIS_APP_SECRET],
}, async () => {
    const watchlistSnapshots = await admin_1.db
        .collectionGroup(collections_1.COLLECTIONS.watchlistItems)
        .where("notificationsEnabled", "==", true)
        .get();
    const stockSymbols = Array.from(new Set(watchlistSnapshots.docs
        .map((doc) => doc.get("stockSymbol"))
        .filter((value) => typeof value === "string" && value.length > 0)));
    logger_1.logger.info("runPriceAlertSweep triggered", {
        schedule: env_1.PRICE_ALERT_SCHEDULE,
        watchlistCount: watchlistSnapshots.size,
        uniqueStockSymbols: stockSymbols,
    });
    // Next implementation steps:
    // 1. Collect registered stock symbols from watchlists.
    // 2. Fetch current prices from KIS.
    // 3. Evaluate rise/drop conditions per user.
    // 4. Persist alert events and send push notifications.
});
