"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getStockAnalysisSnapshot = void 0;
const https_1 = require("firebase-functions/v2/https");
const env_1 = require("../../../config/env");
const appError_1 = require("../../../core/errors/appError");
const logger_1 = require("../../../core/logger/logger");
const stockAnalysisSnapshotService_1 = require("../services/stockAnalysisSnapshotService");
exports.getStockAnalysisSnapshot = (0, https_1.onCall)({
    region: env_1.APP_REGION,
    secrets: [env_1.KIS_APP_KEY, env_1.KIS_APP_SECRET],
}, async (request) => {
    try {
        const stockSymbol = request.data.stockSymbol?.trim();
        const stockName = request.data.stockName?.trim();
        const market = request.data.market?.trim();
        if (!stockSymbol || !stockName) {
            throw new https_1.HttpsError("invalid-argument", "stockSymbol and stockName are required.");
        }
        return await (0, stockAnalysisSnapshotService_1.getOrBuildStockAnalysisSnapshot)({
            stockSymbol,
            stockName,
            market,
        });
    }
    catch (error) {
        if (error instanceof https_1.HttpsError) {
            throw error;
        }
        const appError = error instanceof appError_1.AppError
            ? error
            : new appError_1.AppError("Unexpected error while fetching stock analysis snapshot.", "INTERNAL", 500);
        logger_1.logger.error("getStockAnalysisSnapshot failed", {
            code: appError.code,
            message: appError.message,
        });
        throw new https_1.HttpsError("internal", appError.message);
    }
});
