"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.fetchDomesticQuotePrice = fetchDomesticQuotePrice;
exports.fetchDomesticKisJson = fetchDomesticKisJson;
const node_crypto_1 = require("node:crypto");
const appError_1 = require("../../core/errors/appError");
const logger_1 = require("../../core/logger/logger");
const collections_1 = require("../../shared/firestore/collections");
const KIS_BASE_URL = "https://openapi.koreainvestment.com:9443";
const TOKEN_REFRESH_BUFFER_MS = 60 * 1000;
let tokenCache = null;
async function fetchDomesticQuotePrice(input) {
    return fetchDomesticQuotePriceInternal(input, false);
}
async function fetchDomesticKisJson(input) {
    return fetchDomesticKisJsonInternal(input, false);
}
async function fetchDomesticQuotePriceInternal(input, allowRetry) {
    const stockSymbol = input.stockSymbol.trim();
    if (!stockSymbol) {
        throw new appError_1.AppError("stockSymbol is required.", "invalid-stock-symbol", 400);
    }
    const data = await fetchDomesticKisJsonInternal({
        appKey: input.appKey,
        appSecret: input.appSecret,
        path: "/uapi/domestic-stock/v1/quotations/inquire-price",
        trId: "FHKST01010100",
        query: {
            FID_COND_MRKT_DIV_CODE: "J",
            FID_INPUT_ISCD: stockSymbol,
        },
    }, allowRetry);
    const currentPrice = Number(data.output?.stck_prpr);
    if (!Number.isFinite(currentPrice) || currentPrice <= 0) {
        throw new appError_1.AppError("KIS quote response did not contain a valid current price.", "kis-invalid-quote-response", 502);
    }
    return {
        stockSymbol,
        currentPrice,
        highPrice: parseOptionalNumber(data.output?.stck_hgpr),
        lowPrice: parseOptionalNumber(data.output?.stck_lwpr),
        per: parseOptionalNumber(data.output?.per),
        pbr: parseOptionalNumber(data.output?.pbr),
        marketCap: parseOptionalNumber(data.output?.hts_avls),
        volume: parseOptionalNumber(data.output?.acml_vol),
        asOf: new Date().toISOString(),
    };
}
async function fetchDomesticKisJsonInternal(input, allowRetry) {
    const accessToken = await getAccessToken(input.appKey, input.appSecret);
    const url = new URL(`${KIS_BASE_URL}${input.path}`);
    if (input.query) {
        for (const [key, value] of Object.entries(input.query)) {
            if (value === null || value === undefined) {
                continue;
            }
            url.searchParams.set(key, String(value));
        }
    }
    const response = await fetch(url, {
        method: "GET",
        headers: {
            authorization: `Bearer ${accessToken}`,
            appkey: input.appKey,
            appsecret: input.appSecret,
            tr_id: input.trId,
            custtype: "P",
        },
    });
    const data = (await response.json().catch(() => ({})));
    if (shouldRefreshAccessToken(response.status, data) && !allowRetry) {
        await invalidateAccessToken(input.appKey);
        return fetchDomesticKisJsonInternal(input, true);
    }
    if (!response.ok || data.rt_cd === "1") {
        throw new appError_1.AppError(data.msg1 ?? "Failed to fetch KIS data.", data.msg_cd ?? "kis-request-failed", response.status || 500);
    }
    return data;
}
async function getAccessToken(appKey, appSecret) {
    if (tokenCache !== null &&
        tokenCache.expiresAt - TOKEN_REFRESH_BUFFER_MS > Date.now()) {
        return tokenCache.accessToken;
    }
    const appKeyHash = hashAppKey(appKey);
    const persistedToken = await readPersistedAccessToken(appKeyHash);
    if (persistedToken !== null) {
        tokenCache = persistedToken;
        return persistedToken.accessToken;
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
    await (0, collections_1.kisAccessTokenDoc)(appKeyHash).set({
        accessToken: data.access_token,
        expiresAt,
        updatedAt: new Date().toISOString(),
    });
    logger_1.logger.info("Issued new KIS access token", {
        appKeyHash,
        expiresAt,
    });
    return data.access_token;
}
async function readPersistedAccessToken(appKeyHash) {
    const snapshot = await (0, collections_1.kisAccessTokenDoc)(appKeyHash).get();
    if (!snapshot.exists) {
        return null;
    }
    const data = snapshot.data();
    const accessToken = data.accessToken?.trim();
    const expiresAt = Number(data.expiresAt);
    if (!accessToken || !Number.isFinite(expiresAt)) {
        return null;
    }
    if (expiresAt - TOKEN_REFRESH_BUFFER_MS <= Date.now()) {
        return null;
    }
    return {
        accessToken,
        expiresAt,
    };
}
async function invalidateAccessToken(appKey) {
    tokenCache = null;
    const appKeyHash = hashAppKey(appKey);
    await (0, collections_1.kisAccessTokenDoc)(appKeyHash).delete().catch((error) => {
        logger_1.logger.warn("Failed to delete persisted KIS access token", {
            appKeyHash,
            error: error instanceof Error ? error.message : "unknown",
        });
    });
}
function hashAppKey(appKey) {
    return (0, node_crypto_1.createHash)("sha256").update(appKey).digest("hex").slice(0, 24);
}
function shouldRefreshAccessToken(status, data) {
    if (status === 401 || status === 403) {
        return true;
    }
    const message = `${data.msg_cd ?? ""} ${data.msg1 ?? ""}`.toLowerCase();
    return message.includes("token") && message.includes("expired");
}
function parseOptionalNumber(value) {
    if (value === undefined) {
        return null;
    }
    const normalized = value.trim().replaceAll(",", "");
    if (!normalized || normalized === "-" || normalized === "--") {
        return null;
    }
    const parsed = Number(normalized);
    return Number.isFinite(parsed) ? parsed : null;
}
