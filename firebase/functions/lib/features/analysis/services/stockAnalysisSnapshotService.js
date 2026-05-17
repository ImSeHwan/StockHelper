"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildAndSaveStockAnalysisSnapshot = buildAndSaveStockAnalysisSnapshot;
exports.getOrBuildStockAnalysisSnapshot = getOrBuildStockAnalysisSnapshot;
const env_1 = require("../../../config/env");
const logger_1 = require("../../../core/logger/logger");
const kisClient_1 = require("../../../clients/kis/kisClient");
const stockAnalysisSnapshotRepository_1 = require("../data/stockAnalysisSnapshotRepository");
const stockAnalysisSnapshotParser_1 = require("./stockAnalysisSnapshotParser");
async function buildAndSaveStockAnalysisSnapshot(input) {
    const stockSymbol = input.stockSymbol.trim();
    const stockName = input.stockName.trim();
    const market = input.market?.trim() || "domestic";
    if (!stockSymbol || !stockName) {
        throw new Error("stockSymbol and stockName are required.");
    }
    const fetchedAt = new Date().toISOString();
    const [investorTradeByStockDaily, foreignBrokerPurchaseTrend, programTradeByStock, programTradeByStockDaily] = await Promise.all([
        fetchStockTrendSection(stockAnalysisSnapshotParser_1.KIS_ANALYSIS_ENDPOINTS.investorTradeByStockDaily, stockSymbol),
        fetchStockTrendSection(stockAnalysisSnapshotParser_1.KIS_ANALYSIS_ENDPOINTS.foreignBrokerPurchaseTrend, stockSymbol),
        fetchStockTrendSection(stockAnalysisSnapshotParser_1.KIS_ANALYSIS_ENDPOINTS.programTradeByStock, stockSymbol),
        fetchStockTrendSection(stockAnalysisSnapshotParser_1.KIS_ANALYSIS_ENDPOINTS.programTradeByStockDaily, stockSymbol),
    ]);
    const snapshot = {
        stockSymbol,
        stockName,
        market,
        fetchedAt,
        updatedAt: fetchedAt,
        supplyTrend: {
            investorTradeByStockDaily,
            foreignBrokerPurchaseTrend,
        },
        programTrade: {
            programTradeByStock,
            programTradeByStockDaily,
        },
    };
    await (0, stockAnalysisSnapshotRepository_1.saveStockAnalysisSnapshot)(snapshot);
    logger_1.logger.info("Saved stock analysis snapshot", {
        stockSymbol,
        market,
    });
    return snapshot;
}
async function getOrBuildStockAnalysisSnapshot(input) {
    const stockSymbol = input.stockSymbol.trim();
    const market = input.market?.trim() || "domestic";
    const cached = await (0, stockAnalysisSnapshotRepository_1.getStockAnalysisSnapshot)(market, stockSymbol);
    if (cached) {
        return cached;
    }
    return buildAndSaveStockAnalysisSnapshot(input);
}
async function fetchStockTrendSection(endpoint, stockSymbol) {
    try {
        const today = (0, stockAnalysisSnapshotParser_1.toKstDateString)(new Date());
        const response = await (0, kisClient_1.fetchDomesticKisJson)({
            appKey: env_1.KIS_APP_KEY.value(),
            appSecret: env_1.KIS_APP_SECRET.value(),
            path: endpoint.path,
            trId: endpoint.trId,
            query: (0, stockAnalysisSnapshotParser_1.buildTrendQuery)(endpoint, stockSymbol, today),
        });
        return (0, stockAnalysisSnapshotParser_1.buildStockAnalysisSection)({
            endpoint,
            response,
            fetchedAt: new Date(),
        });
    }
    catch (error) {
        logger_1.logger.warn("Failed to fetch stock analysis section", {
            stockSymbol,
            title: endpoint.title,
            error: error instanceof Error ? error.message : "unknown",
        });
        return null;
    }
}
