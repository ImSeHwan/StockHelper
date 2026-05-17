import { HttpsError, onCall, onRequest } from "firebase-functions/v2/https";

import {
  APP_REGION,
  NAVER_NEWS_CLIENT_ID,
  NAVER_NEWS_CLIENT_SECRET,
} from "../../../config/env";
import { toAppError } from "../../../core/errors/errorMapping";
import { logger } from "../../../core/logger/logger";
import { requireTrimmedString, normalizeTrimmedString } from "../../../core/http/requestValidation";
import { fetchNaverNews } from "../../../clients/naver_news/naverNewsClient";
import {
  buildCachedNewsPayload,
  getCachedNews,
  saveCachedNews,
} from "../data/newsCacheRepository";

interface StockNewsRequest {
  stockSymbol?: string;
  stockName?: string;
  market?: string;
}

async function resolveStockNews(input: {
  stockSymbol: string;
  stockName: string;
  market?: string;
}): Promise<ReturnType<typeof buildCachedNewsPayload> & { cacheHit: boolean }> {
  const stockSymbol = input.stockSymbol.trim();
  const stockName = input.stockName.trim();
  const market = input.market?.trim() || "domestic";

  const cached = await getCachedNews(market, stockSymbol);
  if (cached) {
    return {
      ...cached,
      cacheHit: true,
    };
  }

  const query = `${stockName} 주식`;
  const articles = await fetchNaverNews({
    clientId: NAVER_NEWS_CLIENT_ID.value(),
    clientSecret: NAVER_NEWS_CLIENT_SECRET.value(),
    query,
  });

  const payload = buildCachedNewsPayload({
    stockSymbol,
    stockName,
    market,
    query,
    articles,
    source: "naver_news",
  });

  await saveCachedNews(payload);

  return {
    ...payload,
    cacheHit: false,
  };
}

export const getStockNews = onRequest(
  {
    region: APP_REGION,
    secrets: [NAVER_NEWS_CLIENT_ID, NAVER_NEWS_CLIENT_SECRET],
  },
  async (request, response) => {
    try {
      if (request.method !== "GET") {
        response.status(405).json({ error: "Method not allowed." });
        return;
      }

      const requestUrl = new URL(request.url, `https://${request.headers.host ?? "localhost"}`);
      const stockSymbol = requireTrimmedString(requestUrl.searchParams.get("symbol"), "symbol");
      const stockName = requireTrimmedString(requestUrl.searchParams.get("name"), "name");
      const market = normalizeTrimmedString(requestUrl.searchParams.get("market"));
      const payload = await resolveStockNews({
        stockSymbol,
        stockName,
        market,
      });

      response.status(200).json(payload);
    } catch (error) {
      const appError = toAppError(
        error,
        "Unexpected error while fetching stock news.",
      );

      logger.error("getStockNews failed", {
        code: appError.code,
        message: appError.message,
      });

      response.status(appError.status).json({
        error: appError.code,
        message: appError.message,
      });
    }
  },
);

export const getStockNewsCallable = onCall(
  {
    region: APP_REGION,
    secrets: [NAVER_NEWS_CLIENT_ID, NAVER_NEWS_CLIENT_SECRET],
  },
  async (request: { data: StockNewsRequest }) => {
    try {
      const stockSymbol = requireTrimmedString(request.data.stockSymbol, "stockSymbol");
      const stockName = requireTrimmedString(request.data.stockName, "stockName");
      const market = normalizeTrimmedString(request.data.market);

      return await resolveStockNews({
        stockSymbol,
        stockName,
        market,
      });
    } catch (error) {
      if (error instanceof HttpsError) {
        throw error;
      }

      const appError = toAppError(
        error,
        "Unexpected error while fetching stock news.",
      );

      logger.error("getStockNewsCallable failed", {
        code: appError.code,
        message: appError.message,
      });

      throw new HttpsError("internal", appError.message);
    }
  },
);
