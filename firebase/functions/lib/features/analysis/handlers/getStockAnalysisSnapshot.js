"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getStockAnalysisSnapshot = void 0;
const https_1 = require("firebase-functions/v2/https");
const env_1 = require("../../../config/env");
const errorMapping_1 = require("../../../core/errors/errorMapping");
const logger_1 = require("../../../core/logger/logger");
const requestValidation_1 = require("../../../core/http/requestValidation");
const stockAnalysisSnapshotService_1 = require("../services/stockAnalysisSnapshotService");
exports.getStockAnalysisSnapshot = (0, https_1.onCall)({
    region: env_1.APP_REGION,
    secrets: [env_1.KIS_APP_KEY, env_1.KIS_APP_SECRET],
}, async (request) => {
    try {
        const stockSymbol = (0, requestValidation_1.requireTrimmedString)(request.data.stockSymbol, "stockSymbol");
        const stockName = (0, requestValidation_1.requireTrimmedString)(request.data.stockName, "stockName");
        const market = (0, requestValidation_1.normalizeTrimmedString)(request.data.market);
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
        const appError = (0, errorMapping_1.toAppError)(error, "Unexpected error while fetching stock analysis snapshot.");
        logger_1.logger.error("getStockAnalysisSnapshot failed", {
            code: appError.code,
            message: appError.message,
        });
        throw new https_1.HttpsError("internal", appError.message);
    }
});
