"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.searchStocks = void 0;
const https_1 = require("firebase-functions/v2/https");
const env_1 = require("../../../config/env");
const logger_1 = require("../../../core/logger/logger");
const stockSearchCacheRepository_1 = require("../data/stockSearchCacheRepository");
const kisStockSearchProvider_1 = require("../providers/kisStockSearchProvider");
exports.searchStocks = (0, https_1.onCall)({ region: env_1.APP_REGION }, async (request) => {
    const query = request.data.query?.trim() ?? "";
    if (query.length < 2) {
        throw new https_1.HttpsError("invalid-argument", "query must be at least 2 characters.");
    }
    const normalizedQuery = (0, stockSearchCacheRepository_1.normalizeSearchQuery)(query);
    try {
        const cached = await (0, stockSearchCacheRepository_1.getCachedSearchResult)(normalizedQuery);
        if (cached) {
            return cached;
        }
        const items = await (0, kisStockSearchProvider_1.searchStocksFromProvider)(query);
        return (0, stockSearchCacheRepository_1.saveSearchResult)(query, normalizedQuery, items);
    }
    catch (error) {
        logger_1.logger.error("searchStocks failed", {
            error: error instanceof Error ? error.message : "unknown",
            query: normalizedQuery,
        });
        throw new https_1.HttpsError("internal", "Failed to search stocks.");
    }
});
