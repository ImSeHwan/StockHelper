import { onRequest } from "firebase-functions/v2/https";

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
      const market = requestUrl.searchParams.get("market")?.trim() || "domestic";

      const cached = await getCachedNews(market, stockSymbol);
      if (cached) {
        response.status(200).json({
          ...cached,
          cacheHit: true,
        });
        return;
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

      response.status(200).json({
        ...payload,
        cacheHit: false,
      });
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
