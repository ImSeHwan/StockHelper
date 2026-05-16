import { HttpsError, onCall } from "firebase-functions/v2/https";

import { APP_REGION, KIS_APP_KEY, KIS_APP_SECRET } from "../../../config/env";
import { AppError } from "../../../core/errors/appError";
import { logger } from "../../../core/logger/logger";
import { getOrBuildStockAnalysisSnapshot } from "../services/stockAnalysisSnapshotService";

interface StockAnalysisSnapshotRequest {
  stockSymbol?: string;
  stockName?: string;
  market?: string;
}

export const getStockAnalysisSnapshot = onCall(
  {
    region: APP_REGION,
    secrets: [KIS_APP_KEY, KIS_APP_SECRET],
  },
  async (request: { data: StockAnalysisSnapshotRequest }) => {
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

      return await getOrBuildStockAnalysisSnapshot({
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
          : new AppError(
              "Unexpected error while fetching stock analysis snapshot.",
              "INTERNAL",
              500,
            );

      logger.error("getStockAnalysisSnapshot failed", {
        code: appError.code,
        message: appError.message,
      });

      throw new HttpsError("internal", appError.message);
    }
  },
);
