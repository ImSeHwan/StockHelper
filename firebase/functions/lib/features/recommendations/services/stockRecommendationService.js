"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildAndSaveCurrentStockRecommendations = buildAndSaveCurrentStockRecommendations;
exports.getStoredCurrentStockRecommendations = getStoredCurrentStockRecommendations;
const logger_1 = require("../../../core/logger/logger");
const kisClient_1 = require("../../../clients/kis/kisClient");
const env_1 = require("../../../config/env");
const kisStockSearchProvider_1 = require("../../search/providers/kisStockSearchProvider");
const stockDailyCandleService_1 = require("../../analysis/services/stockDailyCandleService");
const stockRecommendationRepository_1 = require("../data/stockRecommendationRepository");
const technicalRecommendationEngine_1 = require("./technicalRecommendationEngine");
const DEFAULT_TOP_COUNT = 10;
const DEFAULT_UNIVERSE_LIMIT = 200;
const QUOTE_CONCURRENCY = 10;
const CANDLE_CONCURRENCY = 5;
async function buildAndSaveCurrentStockRecommendations() {
    const generatedAt = new Date().toISOString();
    const universe = await loadKospiUniverse(DEFAULT_UNIVERSE_LIMIT);
    logger_1.logger.info("Starting stock recommendation sweep", {
        universeCount: universe.length,
    });
    const recommendations = await mapWithConcurrency(universe, CANDLE_CONCURRENCY, async (item) => {
        try {
            const candles = await (0, stockDailyCandleService_1.fetchStockDailyCandles)(item.symbol, {
                lookbackDays: 420,
                maxCandles: 120,
            });
            const recommendation = (0, technicalRecommendationEngine_1.buildTechnicalRecommendation)({
                stockSymbol: item.symbol,
                stockName: item.name,
                market: item.market,
                candles,
                currentPrice: item.currentPrice,
                marketCap: item.marketCap,
                updatedAt: generatedAt,
            });
            return recommendation;
        }
        catch (error) {
            logger_1.logger.warn("Failed to build stock recommendation", {
                stockSymbol: item.symbol,
                error: error instanceof Error ? error.message : "unknown",
            });
            return null;
        }
    });
    const rankedItems = recommendations
        .filter((item) => item !== null)
        .sort(compareRecommendationItems)
        .map((item, index) => ({
        ...item,
        rank: index + 1,
    }));
    const topItems = rankedItems.slice(0, DEFAULT_TOP_COUNT);
    await (0, stockRecommendationRepository_1.saveCurrentStockRecommendations)({
        market: "KOSPI",
        universeLabel: `KOSPI 시총 상위 ${DEFAULT_UNIVERSE_LIMIT}`,
        universeCount: universe.length,
        generatedAt,
        topItems,
        allItems: rankedItems,
    });
    logger_1.logger.info("Finished stock recommendation sweep", {
        universeCount: universe.length,
        recommendationCount: rankedItems.length,
        topItemCount: topItems.length,
    });
    return {
        market: "KOSPI",
        universeLabel: `KOSPI 시총 상위 ${DEFAULT_UNIVERSE_LIMIT}`,
        universeCount: universe.length,
        topItemCount: topItems.length,
        generatedAt,
        updatedAt: new Date().toISOString(),
        items: topItems,
    };
}
async function getStoredCurrentStockRecommendations() {
    return (0, stockRecommendationRepository_1.getCurrentStockRecommendations)();
}
async function loadKospiUniverse(limit) {
    const kospiItems = await (0, kisStockSearchProvider_1.listStocksFromProvider)({ market: "KOSPI" });
    const quotedItems = await mapWithConcurrency(kospiItems, QUOTE_CONCURRENCY, async (item) => {
        try {
            const quote = await (0, kisClient_1.fetchDomesticQuotePrice)({
                appKey: env_1.KIS_APP_KEY.value(),
                appSecret: env_1.KIS_APP_SECRET.value(),
                stockSymbol: item.symbol,
            });
            return {
                ...item,
                currentPrice: quote.currentPrice,
                marketCap: quote.marketCap,
            };
        }
        catch (error) {
            logger_1.logger.warn("Failed to fetch quote while building KOSPI universe", {
                stockSymbol: item.symbol,
                error: error instanceof Error ? error.message : "unknown",
            });
            return null;
        }
    });
    return quotedItems
        .filter((item) => item !== null)
        .filter((item) => item.marketCap !== null && item.marketCap > 0)
        .sort((left, right) => (right.marketCap ?? 0) - (left.marketCap ?? 0))
        .map((item) => ({
        ...item,
        currentPrice: item.currentPrice ?? null,
    }))
        .slice(0, limit);
}
function compareRecommendationItems(left, right) {
    if (left.score !== right.score) {
        return right.score - left.score;
    }
    if (left.buyScore !== right.buyScore) {
        return right.buyScore - left.buyScore;
    }
    if (left.sellScore !== right.sellScore) {
        return left.sellScore - right.sellScore;
    }
    return (right.marketCap ?? 0) - (left.marketCap ?? 0);
}
async function mapWithConcurrency(items, concurrency, worker) {
    const results = Array(items.length);
    let nextIndex = 0;
    async function runWorker() {
        while (true) {
            const currentIndex = nextIndex;
            nextIndex += 1;
            if (currentIndex >= items.length) {
                return;
            }
            results[currentIndex] = await worker(items[currentIndex], currentIndex);
        }
    }
    await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, () => runWorker()));
    return results;
}
