"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getStockNewsCallable = exports.getStockNews = void 0;
const https_1 = require("firebase-functions/v2/https");
const env_1 = require("../../../config/env");
const appError_1 = require("../../../core/errors/appError");
const logger_1 = require("../../../core/logger/logger");
const naverNewsClient_1 = require("../../../clients/naver_news/naverNewsClient");
const newsCacheRepository_1 = require("../data/newsCacheRepository");
function getRequiredParam(searchParams, key) {
    const value = searchParams.get(key)?.trim();
    if (!value) {
        throw new appError_1.AppError(`Missing required query parameter: ${key}`, "INVALID_ARGUMENT", 400);
    }
    return value;
}
async function resolveStockNews(input) {
    const stockSymbol = input.stockSymbol.trim();
    const stockName = input.stockName.trim();
    const market = input.market?.trim() || "domestic";
    const cached = await (0, newsCacheRepository_1.getCachedNews)(market, stockSymbol);
    if (cached) {
        return {
            ...cached,
            cacheHit: true,
        };
    }
    const query = `${stockName} 주식`;
    const articles = await (0, naverNewsClient_1.fetchNaverNews)({
        clientId: env_1.NAVER_NEWS_CLIENT_ID.value(),
        clientSecret: env_1.NAVER_NEWS_CLIENT_SECRET.value(),
        query,
    });
    const payload = (0, newsCacheRepository_1.buildCachedNewsPayload)({
        stockSymbol,
        stockName,
        market,
        query,
        articles,
        source: "naver_news",
    });
    await (0, newsCacheRepository_1.saveCachedNews)(payload);
    return {
        ...payload,
        cacheHit: false,
    };
}
exports.getStockNews = (0, https_1.onRequest)({
    region: env_1.APP_REGION,
    secrets: [env_1.NAVER_NEWS_CLIENT_ID, env_1.NAVER_NEWS_CLIENT_SECRET],
}, async (request, response) => {
    try {
        if (request.method !== "GET") {
            response.status(405).json({ error: "Method not allowed." });
            return;
        }
        const requestUrl = new URL(request.url, `https://${request.headers.host ?? "localhost"}`);
        const stockSymbol = getRequiredParam(requestUrl.searchParams, "symbol");
        const stockName = getRequiredParam(requestUrl.searchParams, "name");
        const market = requestUrl.searchParams.get("market");
        const payload = await resolveStockNews({
            stockSymbol,
            stockName,
            market: market ?? undefined,
        });
        response.status(200).json(payload);
    }
    catch (error) {
        const appError = error instanceof appError_1.AppError
            ? error
            : new appError_1.AppError("Unexpected error while fetching stock news.", "INTERNAL", 500);
        logger_1.logger.error("getStockNews failed", {
            code: appError.code,
            message: appError.message,
        });
        response.status(appError.status).json({
            error: appError.code,
            message: appError.message,
        });
    }
});
exports.getStockNewsCallable = (0, https_1.onCall)({
    region: env_1.APP_REGION,
    secrets: [env_1.NAVER_NEWS_CLIENT_ID, env_1.NAVER_NEWS_CLIENT_SECRET],
}, async (request) => {
    try {
        const stockSymbol = request.data.stockSymbol?.trim();
        const stockName = request.data.stockName?.trim();
        const market = request.data.market?.trim();
        if (!stockSymbol || !stockName) {
            throw new https_1.HttpsError("invalid-argument", "stockSymbol and stockName are required.");
        }
        return await resolveStockNews({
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
            : new appError_1.AppError("Unexpected error while fetching stock news.", "INTERNAL", 500);
        logger_1.logger.error("getStockNewsCallable failed", {
            code: appError.code,
            message: appError.message,
        });
        throw new https_1.HttpsError("internal", appError.message);
    }
});
