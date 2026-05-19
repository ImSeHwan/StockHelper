import { onSchedule } from "firebase-functions/v2/scheduler";

import { APP_REGION, KIS_APP_KEY, KIS_APP_SECRET } from "../../../config/env";
import { logger } from "../../../core/logger/logger";
import { buildAndSaveCurrentStockRecommendations } from "../services/stockRecommendationService";

export const runStockRecommendationSweep = onSchedule(
  {
    region: APP_REGION,
    schedule: "0 9,18 * * 1-5",
    timeZone: "Asia/Seoul",
    secrets: [KIS_APP_KEY, KIS_APP_SECRET],
  },
  async () => {
    logger.info("runStockRecommendationSweep starting");
    await buildAndSaveCurrentStockRecommendations();
    logger.info("runStockRecommendationSweep finished");
  },
);
