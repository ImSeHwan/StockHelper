import { onSchedule } from "firebase-functions/v2/scheduler";

import {
  APP_REGION,
  KIS_APP_KEY,
  KIS_APP_SECRET,
  PRICE_ALERT_SCHEDULE,
} from "../../../config/env";
import { logger } from "../../../core/logger/logger";

export const runPriceAlertSweep = onSchedule(
  {
    region: APP_REGION,
    schedule: PRICE_ALERT_SCHEDULE,
    timeZone: "Asia/Seoul",
    secrets: [KIS_APP_KEY, KIS_APP_SECRET],
  },
  async () => {
    logger.info("runPriceAlertSweep triggered", {
      schedule: PRICE_ALERT_SCHEDULE,
    });

    // Next implementation steps:
    // 1. Collect registered stock symbols from watchlists.
    // 2. Fetch current prices from KIS.
    // 3. Evaluate rise/drop conditions per user.
    // 4. Persist alert events and send push notifications.
  },
);

