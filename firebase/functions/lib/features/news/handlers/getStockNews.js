"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getStockNews = void 0;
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
        const market = requestUrl.searchParams.get("market")?.trim() || "domestic";
        const cached = await (0, newsCacheRepository_1.getCachedNews)(market, stockSymbol);
        if (cached) {
            response.status(200).json({
                ...cached,
                cacheHit: true,
            });
            return;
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
        response.status(200).json({
            ...payload,
            cacheHit: false,
        });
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
