import { HttpsError, onCall } from "firebase-functions/v2/https";

import { APP_REGION, KIS_APP_KEY, KIS_APP_SECRET } from "../../../config/env";
import { AppError } from "../../../core/errors/appError";
import { logger } from "../../../core/logger/logger";
import { fetchStockDailyCandles } from "../services/stockDailyCandleService";

interface StockDailyCandlesRequest {
  stockSymbol?: string;
  market?: string;
}

export const getStockDailyCandles = onCall(
  {
    region: APP_REGION,
    secrets: [KIS_APP_KEY, KIS_APP_SECRET],
  },
  async (request: { data: StockDailyCandlesRequest }) => {
    try {
      const stockSymbol = request.data.stockSymbol?.trim();
      const market = request.data.market?.trim() || "domestic";

      if (!stockSymbol) {
        throw new HttpsError("invalid-argument", "stockSymbol is required.");
      }

      const candles = await fetchStockDailyCandles(stockSymbol);

      return {
        stockSymbol,
        market,
        fetchedAt: new Date().toISOString(),
        candles,
      };
    } catch (error) {
      if (error instanceof HttpsError) {
        throw error;
      }

      const appError =
        error instanceof AppError
          ? error
          : new AppError(
              "Unexpected error while fetching stock daily candles.",
              "INTERNAL",
              500,
            );

      logger.error("getStockDailyCandles failed", {
        code: appError.code,
        message: appError.message,
      });

      throw new HttpsError("internal", appError.message);
    }
  },
);
