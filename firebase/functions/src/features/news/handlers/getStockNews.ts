import { HttpsError, onCall, onRequest } from "firebase-functions/v2/https";

import {
  APP_REGION,
  NAVER_NEWS_CLIENT_ID,
  NAVER_NEWS_CLIENT_SECRET,
} from "../../../config/env";
import { AppError } from "../../../core/errors/appError";
import { logger } from "../../../core/logger/logger";
import { fetchNaverNews } from "../../../clients/naver_news/naverNewsClient";
import {
  buildCachedNewsPayload,
  getCachedNews,
  saveCachedNews,
} from "../data/newsCacheRepository";

function getRequiredParam(searchParams: URLSearchParams, key: string): string {
  const value = searchParams.get(key)?.trim();
  if (!value) {
    throw new AppError(`Missing required query parameter: ${key}`, "INVALID_ARGUMENT", 400);
  }

  return value;
}

interface StockNewsRequest {
  stockSymbol?: string;
  stockName?: string;
  market?: string;
}

async function resolveStockNews(input: {
  stockSymbol: string;
  stockName: string;
  market?: string;
}): Promise<ReturnType<typeof buildCachedNewsPayload> extends infer T ? T & { cacheHit: boolean } : never> {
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
      const stockSymbol = getRequiredParam(requestUrl.searchParams, "symbol");
      const stockName = getRequiredParam(requestUrl.searchParams, "name");
      const market = requestUrl.searchParams.get("market");
      const payload = await resolveStockNews({
        stockSymbol,
        stockName,
        market: market ?? undefined,
      });

      response.status(200).json(payload);
    } catch (error) {
      const appError =
        error instanceof AppError
          ? error
          : new AppError("Unexpected error while fetching stock news.", "INTERNAL", 500);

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
      const stockSymbol = request.data.stockSymbol?.trim();
      const stockName = request.data.stockName?.trim();
      const market = request.data.market?.trim();

      if (!stockSymbol || !stockName) {
        throw new HttpsError(
          "invalid-argument",
          "stockSymbol and stockName are required.",
        );
      }

      return await resolveStockNews({
        stockSymbol,
        stockName,
        market,
      });
    } catch (error) {
      if (error instanceof HttpsError) {
        throw error;
      }

      const appError =
        error instanceof AppError
          ? error
          : new AppError("Unexpected error while fetching stock news.", "INTERNAL", 500);

      logger.error("getStockNewsCallable failed", {
        code: appError.code,
        message: appError.message,
      });

      throw new HttpsError("internal", appError.message);
    }
  },
);
