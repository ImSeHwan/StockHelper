import { onSchedule } from "firebase-functions/v2/scheduler";

import {
  APP_REGION,
  KIS_APP_KEY,
  KIS_APP_SECRET,
  PRICE_ALERT_SCHEDULE,
} from "../../../config/env";
import { logger } from "../../../core/logger/logger";
import { COLLECTIONS } from "../../../shared/firestore/collections";
import { db } from "../../../shared/firestore/admin";

export const runPriceAlertSweep = onSchedule(
  {
    region: APP_REGION,
    schedule: PRICE_ALERT_SCHEDULE,
    timeZone: "Asia/Seoul",
    secrets: [KIS_APP_KEY, KIS_APP_SECRET],
  },
  async () => {
    const watchlistSnapshots = await db
      .collectionGroup(COLLECTIONS.watchlistItems)
      .where("notificationsEnabled", "==", true)
      .get();

    const stockSymbols = Array.from(
      new Set(
        watchlistSnapshots.docs
          .map((doc) => doc.get("stockSymbol"))
          .filter((value): value is string => typeof value === "string" && value.length > 0),
      ),
    );

    logger.info("runPriceAlertSweep triggered", {
      schedule: PRICE_ALERT_SCHEDULE,
      watchlistCount: watchlistSnapshots.size,
      uniqueStockSymbols: stockSymbols,
    });

    // Next implementation steps:
    // 1. Collect registered stock symbols from watchlists.
    // 2. Fetch current prices from KIS.
    // 3. Evaluate rise/drop conditions per user.
    // 4. Persist alert events and send push notifications.
  },
);
