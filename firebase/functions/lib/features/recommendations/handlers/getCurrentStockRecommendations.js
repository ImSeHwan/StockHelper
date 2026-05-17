"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getCurrentStockRecommendations = void 0;
const https_1 = require("firebase-functions/v2/https");
const env_1 = require("../../../config/env");
const logger_1 = require("../../../core/logger/logger");
const stockRecommendationService_1 = require("../services/stockRecommendationService");
exports.getCurrentStockRecommendations = (0, https_1.onCall)({
    region: env_1.APP_REGION,
}, async () => {
    try {
        const snapshot = await (0, stockRecommendationService_1.getStoredCurrentStockRecommendations)();
        if (snapshot === null) {
            return {
                market: "KOSPI",
                universeLabel: "KOSPI 시총 상위 200",
                universeCount: 0,
                topItemCount: 0,
                generatedAt: null,
                updatedAt: null,
                items: [],
            };
        }
        return snapshot;
    }
    catch (error) {
        logger_1.logger.error("getCurrentStockRecommendations failed", {
            error: error instanceof Error ? error.message : "unknown",
        });
        throw new https_1.HttpsError("internal", "추천 종목을 불러오지 못했습니다.");
    }
});
