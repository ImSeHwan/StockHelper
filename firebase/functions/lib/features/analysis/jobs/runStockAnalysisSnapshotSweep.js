"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.runStockAnalysisSnapshotSweep = void 0;
const scheduler_1 = require("firebase-functions/v2/scheduler");
const env_1 = require("../../../config/env");
const logger_1 = require("../../../core/logger/logger");
const alertSubscriptionRepository_1 = require("../../alerts/data/alertSubscriptionRepository");
const stockAnalysisSnapshotService_1 = require("../services/stockAnalysisSnapshotService");
exports.runStockAnalysisSnapshotSweep = (0, scheduler_1.onSchedule)({
    region: env_1.APP_REGION,
    schedule: "0 8,17 * * 1-5",
    timeZone: "Asia/Seoul",
    secrets: [env_1.KIS_APP_KEY, env_1.KIS_APP_SECRET],
}, async () => {
    const trackedSymbols = await (0, alertSubscriptionRepository_1.listTrackedSymbols)();
    const uniqueSymbols = Array.from(new Map(trackedSymbols
        .map((item) => [item.stockSymbol, item])
        .filter(([stockSymbol, item]) => stockSymbol.trim().length > 0 && item.stockName.trim().length > 0)).values());
    logger_1.logger.info("runStockAnalysisSnapshotSweep starting", {
        symbolCount: uniqueSymbols.length,
    });
    let successCount = 0;
    let failureCount = 0;
    for (const item of uniqueSymbols) {
        try {
            await (0, stockAnalysisSnapshotService_1.buildAndSaveStockAnalysisSnapshot)({
                stockSymbol: item.stockSymbol,
                stockName: item.stockName,
                market: "domestic",
            });
            successCount += 1;
        }
        catch (error) {
            failureCount += 1;
            logger_1.logger.error("Failed to build stock analysis snapshot", {
                stockSymbol: item.stockSymbol,
                error: error instanceof Error ? error.message : "unknown",
            });
        }
    }
    logger_1.logger.info("runStockAnalysisSnapshotSweep finished", {
        symbolCount: uniqueSymbols.length,
        successCount,
        failureCount,
    });
});
