"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getStockDailyCandles = void 0;
const https_1 = require("firebase-functions/v2/https");
const kisClient_1 = require("../../../clients/kis/kisClient");
const env_1 = require("../../../config/env");
const appError_1 = require("../../../core/errors/appError");
const logger_1 = require("../../../core/logger/logger");
exports.getStockDailyCandles = (0, https_1.onCall)({
    region: env_1.APP_REGION,
    secrets: [env_1.KIS_APP_KEY, env_1.KIS_APP_SECRET],
}, async (request) => {
    try {
        const stockSymbol = request.data.stockSymbol?.trim();
        const market = request.data.market?.trim() || "domestic";
        if (!stockSymbol) {
            throw new https_1.HttpsError("invalid-argument", "stockSymbol is required.");
        }
        const candles = await fetchStockDailyCandles(stockSymbol);
        return {
            stockSymbol,
            market,
            fetchedAt: new Date().toISOString(),
            candles,
        };
    }
    catch (error) {
        if (error instanceof https_1.HttpsError) {
            throw error;
        }
        const appError = error instanceof appError_1.AppError
            ? error
            : new appError_1.AppError("Unexpected error while fetching stock daily candles.", "INTERNAL", 500);
        logger_1.logger.error("getStockDailyCandles failed", {
            code: appError.code,
            message: appError.message,
        });
        throw new https_1.HttpsError("internal", appError.message);
    }
});
async function fetchStockDailyCandles(stockSymbol) {
    const endDate = formatCompactDate(new Date());
    const startDate = formatCompactDate(daysAgo(420));
    const response = await (0, kisClient_1.fetchDomesticKisJson)({
        appKey: env_1.KIS_APP_KEY.value(),
        appSecret: env_1.KIS_APP_SECRET.value(),
        path: "/uapi/domestic-stock/v1/quotations/inquire-daily-itemchartprice",
        trId: "FHKST03010100",
        query: {
            FID_COND_MRKT_DIV_CODE: "J",
            FID_INPUT_ISCD: stockSymbol,
            FID_INPUT_DATE_1: startDate,
            FID_INPUT_DATE_2: endDate,
            FID_PERIOD_DIV_CODE: "D",
            FID_ORG_ADJ_PRC: "1",
        },
    });
    return normalizeCandles(response.output2).slice(-120);
}
function normalizeCandles(value) {
    if (!Array.isArray(value)) {
        return [];
    }
    return value
        .map((item) => normalizeCandle(item))
        .filter((item) => item !== null)
        .sort((left, right) => left.date.localeCompare(right.date));
}
function normalizeCandle(value) {
    if (!value || typeof value !== "object") {
        return null;
    }
    const raw = value;
    const date = raw.stck_bsop_date?.toString().trim() ?? "";
    const open = parseFiniteNumber(raw.stck_oprc);
    const high = parseFiniteNumber(raw.stck_hgpr);
    const low = parseFiniteNumber(raw.stck_lwpr);
    const close = parseFiniteNumber(raw.stck_clpr);
    const volume = parseFiniteNumber(raw.acml_vol);
    if (date.length != 8 ||
        open === null ||
        high === null ||
        low === null ||
        close === null ||
        volume === null) {
        return null;
    }
    return {
        date,
        open,
        high,
        low,
        close,
        volume,
    };
}
function parseFiniteNumber(value) {
    const parsed = typeof value === "number"
        ? value
        : typeof value === "string"
            ? Number(value.trim())
            : Number.NaN;
    if (!Number.isFinite(parsed)) {
        return null;
    }
    return parsed;
}
function formatCompactDate(date) {
    const year = date.getFullYear().toString().padStart(4, "0");
    const month = (date.getMonth() + 1).toString().padStart(2, "0");
    const day = date.getDate().toString().padStart(2, "0");
    return `${year}${month}${day}`;
}
function daysAgo(days) {
    const date = new Date();
    date.setDate(date.getDate() - days);
    return date;
}
