import { HttpsError, onCall } from "firebase-functions/v2/https";

import { APP_REGION } from "../../../config/env";
import { logger } from "../../../core/logger/logger";
import { getStoredCurrentStockRecommendations } from "../services/stockRecommendationService";

export const getCurrentStockRecommendations = onCall(
  {
    region: APP_REGION,
  },
  async () => {
    try {
      const snapshot = await getStoredCurrentStockRecommendations();
      if (snapshot === null) {
        return {
          market: "KOSPI",
          universeLabel: "KOSPI 시총 상위 200",
          universeCount: 0,
          topItemCount: 0,
          generatedAt: null,
          updatedAt: null,
          items: [],
        };
      }

      return snapshot;
    } catch (error) {
      logger.error("getCurrentStockRecommendations failed", {
        error: error instanceof Error ? error.message : "unknown",
      });
      throw new HttpsError("internal", "추천 종목을 불러오지 못했습니다.");
    }
  },
);
