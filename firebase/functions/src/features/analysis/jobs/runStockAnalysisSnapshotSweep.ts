import { onSchedule } from "firebase-functions/v2/scheduler";

import { APP_REGION, KIS_APP_KEY, KIS_APP_SECRET } from "../../../config/env";
import { logger } from "../../../core/logger/logger";
import { listTrackedSymbols } from "../../alerts/data/alertSubscriptionRepository";
import { buildAndSaveStockAnalysisSnapshot } from "../services/stockAnalysisSnapshotService";

export const runStockAnalysisSnapshotSweep = onSchedule(
  {
    region: APP_REGION,
    schedule: "0 8,17 * * 1-5",
    timeZone: "Asia/Seoul",
    secrets: [KIS_APP_KEY, KIS_APP_SECRET],
  },
  async () => {
    const trackedSymbols = await listTrackedSymbols();
    const uniqueSymbols = Array.from(
      new Map(
        trackedSymbols
          .map((item) => [item.stockSymbol, item] as const)
          .filter(([stockSymbol, item]) => stockSymbol.trim().length > 0 && item.stockName.trim().length > 0),
      ).values(),
    );

    logger.info("runStockAnalysisSnapshotSweep starting", {
      symbolCount: uniqueSymbols.length,
    });

    let successCount = 0;
    let failureCount = 0;

    for (const item of uniqueSymbols) {
      try {
        await buildAndSaveStockAnalysisSnapshot({
          stockSymbol: item.stockSymbol,
          stockName: item.stockName,
          market: "domestic",
        });
        successCount += 1;
      } catch (error) {
        failureCount += 1;
        logger.error("Failed to build stock analysis snapshot", {
          stockSymbol: item.stockSymbol,
          error: error instanceof Error ? error.message : "unknown",
        });
      }
    }

    logger.info("runStockAnalysisSnapshotSweep finished", {
      symbolCount: uniqueSymbols.length,
      successCount,
      failureCount,
    });
  },
);
