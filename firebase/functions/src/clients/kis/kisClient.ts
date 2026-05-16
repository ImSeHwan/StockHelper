import { createHash } from "node:crypto";

import { AppError } from "../../core/errors/appError";
import { logger } from "../../core/logger/logger";
import { kisAccessTokenDoc } from "../../shared/firestore/collections";

export interface QuotePriceResult {
  stockSymbol: string;
  currentPrice: number;
  highPrice: number | null;
  lowPrice: number | null;
  per: number | null;
  pbr: number | null;
  marketCap: number | null;
  volume: number | null;
  asOf: string;
}

interface AccessTokenResponse {
  access_token?: string;
  expires_in?: number | string;
}

interface QuoteResponse {
  rt_cd?: string;
  msg_cd?: string;
  msg1?: string;
  output?: {
    stck_prpr?: string;
    stck_hgpr?: string;
    stck_lwpr?: string;
    per?: string;
    pbr?: string;
    hts_avls?: string;
    acml_vol?: string;
  };
}

interface KisResponse {
  rt_cd?: string;
  msg_cd?: string;
  msg1?: string;
  output?: unknown;
  output1?: unknown;
  output2?: unknown;
}

export interface DomesticKisRequest {
  appKey: string;
  appSecret: string;
  path: string;
  trId: string;
  query?: Record<string, string | number | boolean | null | undefined>;
}

interface PersistedAccessToken {
  accessToken?: string;
  expiresAt?: number;
  updatedAt?: string;
}

const KIS_BASE_URL = "https://openapi.koreainvestment.com:9443";
const TOKEN_REFRESH_BUFFER_MS = 60 * 1000;

let tokenCache:
  | {
      accessToken: string;
      expiresAt: number;
    }
  | null = null;

export async function fetchDomesticQuotePrice(input: {
  appKey: string;
  appSecret: string;
  stockSymbol: string;
}): Promise<QuotePriceResult> {
  return fetchDomesticQuotePriceInternal(input, false);
}

export async function fetchDomesticKisJson<T = KisResponse>(
  input: DomesticKisRequest,
): Promise<T> {
  return fetchDomesticKisJsonInternal<T>(input, false);
}

async function fetchDomesticQuotePriceInternal(
  input: {
    appKey: string;
    appSecret: string;
    stockSymbol: string;
  },
  allowRetry: boolean,
): Promise<QuotePriceResult> {
  const stockSymbol = input.stockSymbol.trim();
  if (!stockSymbol) {
    throw new AppError("stockSymbol is required.", "invalid-stock-symbol", 400);
  }

  const data = await fetchDomesticKisJsonInternal<QuoteResponse>(
    {
      appKey: input.appKey,
      appSecret: input.appSecret,
      path: "/uapi/domestic-stock/v1/quotations/inquire-price",
      trId: "FHKST01010100",
      query: {
        FID_COND_MRKT_DIV_CODE: "J",
        FID_INPUT_ISCD: stockSymbol,
      },
    },
    allowRetry,
  );

  const currentPrice = Number(data.output?.stck_prpr);
  if (!Number.isFinite(currentPrice) || currentPrice <= 0) {
    throw new AppError(
      "KIS quote response did not contain a valid current price.",
      "kis-invalid-quote-response",
      502,
    );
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

async function fetchDomesticKisJsonInternal<T>(
  input: DomesticKisRequest,
  allowRetry: boolean,
): Promise<T> {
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

  const data = (await response.json().catch(() => ({}))) as KisResponse;
  if (shouldRefreshAccessToken(response.status, data) && !allowRetry) {
    await invalidateAccessToken(input.appKey);
    return fetchDomesticKisJsonInternal<T>(input, true);
  }

  if (!response.ok || data.rt_cd === "1") {
    throw new AppError(
      data.msg1 ?? "Failed to fetch KIS data.",
      data.msg_cd ?? "kis-request-failed",
      response.status || 500,
    );
  }

  return data as T;
}

async function getAccessToken(appKey: string, appSecret: string): Promise<string> {
  if (
    tokenCache !== null &&
    tokenCache.expiresAt - TOKEN_REFRESH_BUFFER_MS > Date.now()
  ) {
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

  const data = (await response.json()) as AccessTokenResponse & QuoteResponse;
  if (!response.ok || !data.access_token) {
    throw new AppError(
      data.msg1 ?? "Failed to issue KIS access token.",
      data.msg_cd ?? "kis-token-failed",
      response.status || 500,
    );
  }

  const expiresInSeconds = Number(data.expires_in);
  const expiresAt =
    Date.now() +
    (Number.isFinite(expiresInSeconds) && expiresInSeconds > 0
      ? expiresInSeconds * 1000
      : 0);

  tokenCache = {
    accessToken: data.access_token,
    expiresAt,
  };

  await kisAccessTokenDoc(appKeyHash).set({
    accessToken: data.access_token,
    expiresAt,
    updatedAt: new Date().toISOString(),
  } satisfies PersistedAccessToken);

  logger.info("Issued new KIS access token", {
    appKeyHash,
    expiresAt,
  });

  return data.access_token;
}

async function readPersistedAccessToken(
  appKeyHash: string,
): Promise<{
  accessToken: string;
  expiresAt: number;
} | null> {
  const snapshot = await kisAccessTokenDoc(appKeyHash).get();
  if (!snapshot.exists) {
    return null;
  }

  const data = snapshot.data() as PersistedAccessToken;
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

async function invalidateAccessToken(appKey: string): Promise<void> {
  tokenCache = null;

  const appKeyHash = hashAppKey(appKey);
  await kisAccessTokenDoc(appKeyHash).delete().catch((error: unknown) => {
    logger.warn("Failed to delete persisted KIS access token", {
      appKeyHash,
      error: error instanceof Error ? error.message : "unknown",
    });
  });
}

function hashAppKey(appKey: string): string {
  return createHash("sha256").update(appKey).digest("hex").slice(0, 24);
}

function shouldRefreshAccessToken(
  status: number,
  data: { msg_cd?: string; msg1?: string },
): boolean {
  if (status === 401 || status === 403) {
    return true;
  }

  const message = `${data.msg_cd ?? ""} ${data.msg1 ?? ""}`.toLowerCase();
  return message.includes("token") && message.includes("expired");
}

function parseOptionalNumber(value: string | undefined): number | null {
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
