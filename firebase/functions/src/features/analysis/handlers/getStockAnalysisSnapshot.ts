import { HttpsError, onCall } from "firebase-functions/v2/https";

import { APP_REGION, KIS_APP_KEY, KIS_APP_SECRET } from "../../../config/env";
import { toAppError } from "../../../core/errors/errorMapping";
import { logger } from "../../../core/logger/logger";
import { requireTrimmedString, normalizeTrimmedString } from "../../../core/http/requestValidation";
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
      const stockSymbol = requireTrimmedString(request.data.stockSymbol, "stockSymbol");
      const stockName = requireTrimmedString(request.data.stockName, "stockName");
      const market = normalizeTrimmedString(request.data.market);

      return await getOrBuildStockAnalysisSnapshot({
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
        "Unexpected error while fetching stock analysis snapshot.",
      );

      logger.error("getStockAnalysisSnapshot failed", {
        code: appError.code,
        message: appError.message,
      });

      throw new HttpsError("internal", appError.message);
    }
  },
);
