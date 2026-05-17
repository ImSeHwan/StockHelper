"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const strict_1 = __importDefault(require("node:assert/strict"));
const node_test_1 = __importDefault(require("node:test"));
const technicalRecommendationEngine_1 = require("./technicalRecommendationEngine");
(0, node_test_1.default)("buildTechnicalRecommendation returns null when there are not enough candles", () => {
    const candles = buildCandles(30);
    const recommendation = (0, technicalRecommendationEngine_1.buildTechnicalRecommendation)({
        stockSymbol: "000001",
        stockName: "샘플",
        market: "KOSPI",
        candles,
        currentPrice: 1000,
        marketCap: 1000000,
        updatedAt: "2026-05-17T00:00:00.000Z",
    });
    strict_1.default.equal(recommendation, null);
});
(0, node_test_1.default)("buildTechnicalRecommendation builds a ranked recommendation from stable candles", () => {
    const candles = buildCandles(120);
    const recommendation = (0, technicalRecommendationEngine_1.buildTechnicalRecommendation)({
        stockSymbol: "005930",
        stockName: "테스트전자",
        market: "KOSPI",
        candles,
        currentPrice: 1595,
        marketCap: 100000000,
        updatedAt: "2026-05-17T00:00:00.000Z",
    });
    strict_1.default.notEqual(recommendation, null);
    strict_1.default.equal(recommendation?.stockSymbol, "005930");
    strict_1.default.equal(Array.isArray(recommendation?.reasons), true);
    strict_1.default.equal(recommendation?.metrics.latestDate, candles.at(-1)?.date);
});
function buildCandles(length) {
    return Array.from({ length }, (_, index) => {
        const base = 1000 + (index * 5);
        const close = index >= length - 3
            ? base + 20
            : index == length - 4
                ? base - 15
                : base;
        return {
            date: `202501${(index + 1).toString().padStart(2, "0")}`,
            open: close - 5,
            high: close + 8,
            low: close - 10,
            close,
            volume: index >= length - 2 ? 20000 : 10000,
        };
    });
}
