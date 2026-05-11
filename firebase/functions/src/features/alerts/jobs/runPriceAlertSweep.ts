import { onSchedule } from "firebase-functions/v2/scheduler";
import { FieldValue, WriteBatch } from "firebase-admin/firestore";

import {
  APP_REGION,
  KIS_APP_KEY,
  KIS_APP_SECRET,
  PRICE_ALERT_SCHEDULE,
} from "../../../config/env";
import { fetchDomesticQuotePrice } from "../../../clients/kis/kisClient";
import { logger } from "../../../core/logger/logger";
import { messaging } from "../../../shared/firestore/admin";
import { evaluateAlert } from "../domain/evaluateAlert";
import { type UserAlertSettings, DEFAULT_USER_ALERT_SETTINGS } from "../../../shared/dto/userAlertSettings";
import { listDeviceTokens } from "../../watchlist/data/deviceTokenRepository";
import {
  COLLECTIONS,
  alertEventsCollection,
  userAlertSettingsDoc,
} from "../../../shared/firestore/collections";
import { db } from "../../../shared/firestore/admin";
import type { WatchlistItem } from "../../watchlist/domain/watchlistItem";

const ALERT_COOLDOWN_MS = 24 * 60 * 60 * 1000;

interface SweepWatchlistItem {
  uid: string;
  docPath: string;
  data: WatchlistItem;
}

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

    const watchlistItems = watchlistSnapshots.docs
      .map((doc) => {
        const uid = doc.ref.parent.parent?.id;
        if (!uid) {
          return null;
        }

        return {
          uid,
          docPath: doc.ref.path,
          data: doc.data() as WatchlistItem,
        } satisfies SweepWatchlistItem;
      })
      .filter((item): item is SweepWatchlistItem => item !== null);

    const stockSymbols = Array.from(
      new Set(
        watchlistItems
          .map((item) => item.data.stockSymbol)
          .filter((value): value is string => typeof value === "string" && value.length > 0),
      ),
    );

    logger.info("runPriceAlertSweep triggered", {
      schedule: PRICE_ALERT_SCHEDULE,
      watchlistCount: watchlistItems.length,
      uniqueStockSymbols: stockSymbols,
    });

    if (stockSymbols.length === 0) {
      return;
    }

    const quoteEntries = await Promise.all(
      stockSymbols.map(async (stockSymbol) => {
        const quote = await fetchDomesticQuotePrice({
          appKey: KIS_APP_KEY.value(),
          appSecret: KIS_APP_SECRET.value(),
          stockSymbol,
        });

        return [stockSymbol, quote] as const;
      }),
    );
    const quotes = new Map(quoteEntries);
    const settingsCache = new Map<string, UserAlertSettings>();
    let processedCount = 0;
    let triggeredCount = 0;

    for (const item of watchlistItems) {
      const quote = quotes.get(item.data.stockSymbol);
      if (!quote) {
        continue;
      }

      const settings = await getUserAlertSettings(item.uid, settingsCache);
      const currentPrice = quote.currentPrice;
      const nextLowest = deriveLowestPrice(item.data.lowestPriceSinceAdded, currentPrice);
      const nextHighest = deriveHighestPrice(
        item.data.averagePurchasePrice,
        item.data.highestPriceSinceOwned,
        currentPrice,
      );

      const evaluation = evaluateAlert({
        currentPrice,
        lowestPriceSinceAdded: nextLowest,
        highestPriceSinceOwned: nextHighest,
        averagePurchasePrice: item.data.averagePurchasePrice,
        riseThresholdPercent: settings.riseThresholdPercent,
        dropThresholdPercent: settings.dropThresholdPercent,
      });

      const shouldTriggerRise =
        evaluation.shouldTriggerRise &&
        canTriggerAgain(item.data.lastRiseAlertTriggeredAt);
      const shouldTriggerDrop =
        evaluation.shouldTriggerDrop &&
        canTriggerAgain(item.data.lastDropAlertTriggeredAt);

      const batch = db.batch();
      applyWatchlistUpdate(batch, item, {
        currentPrice,
        currentPriceAsOf: quote.asOf,
        lowestPriceSinceAdded: nextLowest,
        highestPriceSinceOwned: nextHighest,
        lastRiseAlertTriggeredAt: shouldTriggerRise
          ? quote.asOf
          : item.data.lastRiseAlertTriggeredAt,
        lastDropAlertTriggeredAt: shouldTriggerDrop
          ? quote.asOf
          : item.data.lastDropAlertTriggeredAt,
      });

      if (settings.notificationsEnabled) {
        if (shouldTriggerRise) {
          const eventRef = addAlertEvent(batch, item.uid, {
            stockSymbol: item.data.stockSymbol,
            direction: "rise",
            triggerPrice: currentPrice,
            referencePrice: nextLowest,
            thresholdPercent: settings.riseThresholdPercent,
            triggeredAt: quote.asOf,
          });
          await sendPriceAlertNotification(item.uid, {
            stockName: item.data.stockName,
            stockSymbol: item.data.stockSymbol,
            direction: "rise",
            triggerPrice: currentPrice,
            thresholdPercent: settings.riseThresholdPercent,
            eventRefPath: eventRef.path,
          });
          triggeredCount += 1;
        }

        if (shouldTriggerDrop) {
          const eventRef = addAlertEvent(batch, item.uid, {
            stockSymbol: item.data.stockSymbol,
            direction: "drop",
            triggerPrice: currentPrice,
            referencePrice: nextHighest,
            thresholdPercent: settings.dropThresholdPercent,
            triggeredAt: quote.asOf,
          });
          await sendPriceAlertNotification(item.uid, {
            stockName: item.data.stockName,
            stockSymbol: item.data.stockSymbol,
            direction: "drop",
            triggerPrice: currentPrice,
            thresholdPercent: settings.dropThresholdPercent,
            eventRefPath: eventRef.path,
          });
          triggeredCount += 1;
        }
      }

      await batch.commit();
      processedCount += 1;
    }

    logger.info("runPriceAlertSweep completed", {
      processedCount,
      triggeredCount,
      quoteCount: quotes.size,
    });
  },
);

async function getUserAlertSettings(
  uid: string,
  cache: Map<string, UserAlertSettings>,
): Promise<UserAlertSettings> {
  const cached = cache.get(uid);
  if (cached) {
    return cached;
  }

  const snapshot = await userAlertSettingsDoc(uid).get();
  const settings = snapshot.exists
    ? (snapshot.data() as UserAlertSettings)
    : {
        riseThresholdPercent: DEFAULT_USER_ALERT_SETTINGS.riseThresholdPercent,
        dropThresholdPercent: DEFAULT_USER_ALERT_SETTINGS.dropThresholdPercent,
        notificationsEnabled: DEFAULT_USER_ALERT_SETTINGS.notificationsEnabled,
        updatedAt: new Date().toISOString(),
      };

  cache.set(uid, settings);
  return settings;
}

function deriveLowestPrice(
  existingLowest: number | null,
  currentPrice: number,
): number {
  if (existingLowest === null || existingLowest <= 0) {
    return currentPrice;
  }

  return Math.min(existingLowest, currentPrice);
}

function deriveHighestPrice(
  averagePurchasePrice: number | null,
  existingHighest: number | null,
  currentPrice: number,
): number | null {
  if (averagePurchasePrice === null) {
    return existingHighest;
  }

  if (existingHighest === null || existingHighest <= 0) {
    return currentPrice;
  }

  return Math.max(existingHighest, currentPrice);
}

function canTriggerAgain(lastTriggeredAt: string | null): boolean {
  if (!lastTriggeredAt) {
    return true;
  }

  const lastTriggeredMs = Date.parse(lastTriggeredAt);
  if (Number.isNaN(lastTriggeredMs)) {
    return true;
  }

  return Date.now() - lastTriggeredMs >= ALERT_COOLDOWN_MS;
}

function applyWatchlistUpdate(
  batch: WriteBatch,
  item: SweepWatchlistItem,
  next: {
    currentPrice: number;
    currentPriceAsOf: string;
    lowestPriceSinceAdded: number;
    highestPriceSinceOwned: number | null;
    lastRiseAlertTriggeredAt: string | null;
    lastDropAlertTriggeredAt: string | null;
  },
): void {
  batch.set(
    db.doc(item.docPath),
    {
      currentPrice: next.currentPrice,
      currentPriceAsOf: next.currentPriceAsOf,
      lowestPriceSinceAdded: next.lowestPriceSinceAdded,
      highestPriceSinceOwned: next.highestPriceSinceOwned,
      lastRiseAlertTriggeredAt: next.lastRiseAlertTriggeredAt,
      lastDropAlertTriggeredAt: next.lastDropAlertTriggeredAt,
    },
    { merge: true },
  );
}

function addAlertEvent(
  batch: WriteBatch,
  uid: string,
  input: {
    stockSymbol: string;
    direction: "rise" | "drop";
    triggerPrice: number;
    referencePrice: number | null;
    thresholdPercent: number;
    triggeredAt: string;
  },
){
  const docRef = alertEventsCollection(uid).doc();
  batch.set(docRef, {
    stockSymbol: input.stockSymbol,
    direction: input.direction,
    triggerPrice: input.triggerPrice,
    referencePrice: input.referencePrice,
    thresholdPercent: input.thresholdPercent,
    triggeredAt: input.triggeredAt,
    sent: false,
    createdAt: FieldValue.serverTimestamp(),
  });

  return docRef;
}

async function sendPriceAlertNotification(
  uid: string,
  input: {
    stockName: string;
    stockSymbol: string;
    direction: "rise" | "drop";
    triggerPrice: number;
    thresholdPercent: number;
    eventRefPath: string;
  },
): Promise<void> {
  const deviceTokens = await listDeviceTokens(uid);
  const tokens = deviceTokens
    .map((item) => item.token.trim())
    .filter((token) => token.length > 0);

  if (tokens.length === 0) {
    return;
  }

  const directionText = input.direction === "rise" ? "상승" : "하락";
  const response = await messaging.sendEachForMulticast({
    tokens,
    notification: {
      title: `${input.stockName} ${directionText} 알림`,
      body:
        `${input.stockName}(${input.stockSymbol}) ` +
        `${formatPrice(input.triggerPrice)} / 기준 ${input.thresholdPercent.toFixed(0)}% ${directionText}`,
    },
    data: {
      stockSymbol: input.stockSymbol,
      direction: input.direction,
      eventRefPath: input.eventRefPath,
    },
  });

  if (response.successCount > 0) {
    await db.doc(input.eventRefPath).set({ sent: true }, { merge: true });
  }

  if (response.failureCount > 0) {
    logger.warn("sendPriceAlertNotification partial failure", {
      uid,
      stockSymbol: input.stockSymbol,
      successCount: response.successCount,
      failureCount: response.failureCount,
    });
  }
}

function formatPrice(value: number): string {
  return `${Math.round(value).toLocaleString("ko-KR")}원`;
}
