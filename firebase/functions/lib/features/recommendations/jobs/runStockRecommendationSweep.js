"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.runStockRecommendationSweep = void 0;
const scheduler_1 = require("firebase-functions/v2/scheduler");
const env_1 = require("../../../config/env");
const logger_1 = require("../../../core/logger/logger");
const stockRecommendationService_1 = require("../services/stockRecommendationService");
exports.runStockRecommendationSweep = (0, scheduler_1.onSchedule)({
    region: env_1.APP_REGION,
    schedule: "0 9,18 * * 1-5",
    timeZone: "Asia/Seoul",
    secrets: [env_1.KIS_APP_KEY, env_1.KIS_APP_SECRET],
}, async () => {
    logger_1.logger.info("runStockRecommendationSweep starting");
    await (0, stockRecommendationService_1.buildAndSaveCurrentStockRecommendations)();
    logger_1.logger.info("runStockRecommendationSweep finished");
});
