"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.fetchDomesticQuotePrice = fetchDomesticQuotePrice;
const appError_1 = require("../../core/errors/appError");
const KIS_BASE_URL = "https://openapi.koreainvestment.com:9443";
const TOKEN_REFRESH_BUFFER_MS = 60 * 1000;
let tokenCache = null;
async function fetchDomesticQuotePrice(input) {
    const stockSymbol = input.stockSymbol.trim();
    if (!stockSymbol) {
        throw new appError_1.AppError("stockSymbol is required.", "invalid-stock-symbol", 400);
    }
    const accessToken = await getAccessToken(input.appKey, input.appSecret);
    const url = new URL(`${KIS_BASE_URL}/uapi/domestic-stock/v1/quotations/inquire-price`);
    url.searchParams.set("FID_COND_MRKT_DIV_CODE", "J");
    url.searchParams.set("FID_INPUT_ISCD", stockSymbol);
    const response = await fetch(url, {
        method: "GET",
        headers: {
            authorization: `Bearer ${accessToken}`,
            appkey: input.appKey,
            appsecret: input.appSecret,
            tr_id: "FHKST01010100",
            custtype: "P",
        },
    });
    const data = (await response.json());
    if (!response.ok || data.rt_cd === "1") {
        throw new appError_1.AppError(data.msg1 ?? "Failed to fetch domestic quote price from KIS.", data.msg_cd ?? "kis-quote-failed", response.status || 500);
    }
    const currentPrice = Number(data.output?.stck_prpr);
    if (!Number.isFinite(currentPrice) || currentPrice <= 0) {
        throw new appError_1.AppError("KIS quote response did not contain a valid current price.", "kis-invalid-quote-response", 502);
    }
    return {
        stockSymbol,
        currentPrice,
        asOf: new Date().toISOString(),
    };
}
async function getAccessToken(appKey, appSecret) {
    if (tokenCache !== null &&
        tokenCache.expiresAt - TOKEN_REFRESH_BUFFER_MS > Date.now()) {
        return tokenCache.accessToken;
    }
    const response = await fetch(`${KIS_BASE_URL}/oauth2/tokenP`, {
        method: "POST",
        headers: {
            "content-type": "application/json",
        },
        body: JSON.stringify({
            grant_type: "client_credentials",
            appkey: appKey,
            appsecret: appSecret,
        }),
    });
    const data = (await response.json());
    if (!response.ok || !data.access_token) {
        throw new appError_1.AppError(data.msg1 ?? "Failed to issue KIS access token.", data.msg_cd ?? "kis-token-failed", response.status || 500);
    }
    const expiresInSeconds = Number(data.expires_in);
    const expiresAt = Date.now() +
        (Number.isFinite(expiresInSeconds) && expiresInSeconds > 0
            ? expiresInSeconds * 1000
            : 0);
    tokenCache = {
        accessToken: data.access_token,
        expiresAt,
    };
    return data.access_token;
}
