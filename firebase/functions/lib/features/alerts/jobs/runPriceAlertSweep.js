"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.runPriceAlertSweep = void 0;
const scheduler_1 = require("firebase-functions/v2/scheduler");
const env_1 = require("../../../config/env");
const logger_1 = require("../../../core/logger/logger");
exports.runPriceAlertSweep = (0, scheduler_1.onSchedule)({
    region: env_1.APP_REGION,
    schedule: env_1.PRICE_ALERT_SCHEDULE,
    timeZone: "Asia/Seoul",
    secrets: [env_1.KIS_APP_KEY, env_1.KIS_APP_SECRET],
}, async () => {
    logger_1.logger.info("runPriceAlertSweep triggered", {
        schedule: env_1.PRICE_ALERT_SCHEDULE,
    });
    // Next implementation steps:
    // 1. Collect registered stock symbols from watchlists.
    // 2. Fetch current prices from KIS.
    // 3. Evaluate rise/drop conditions per user.
    // 4. Persist alert events and send push notifications.
});
