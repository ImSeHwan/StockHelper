import { HttpsError, onCall } from "firebase-functions/v2/https";

import { APP_REGION } from "../../../config/env";
import { logger } from "../../../core/logger/logger";
import {
  getCachedSearchResult,
  normalizeSearchQuery,
  saveSearchResult,
} from "../data/stockSearchCacheRepository";
import { searchStocksFromProvider } from "../providers/kisStockSearchProvider";

interface SearchStocksRequest {
  query?: string;
}

export const searchStocks = onCall(
  { region: APP_REGION },
  async (request: { data: SearchStocksRequest }) => {
    const query = request.data.query?.trim() ?? "";

    if (query.length < 2) {
      throw new HttpsError("invalid-argument", "query must be at least 2 characters.");
    }

    const normalizedQuery = normalizeSearchQuery(query);

    try {
      const cached = await getCachedSearchResult(normalizedQuery);
      if (cached) {
        return cached;
      }

      const items = await searchStocksFromProvider(query);
      return saveSearchResult(query, normalizedQuery, items);
    } catch (error) {
      logger.error("searchStocks failed", {
        error: error instanceof Error ? error.message : "unknown",
        query: normalizedQuery,
      });
      throw new HttpsError("internal", "Failed to search stocks.");
    }
  },
);
