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
import { getDomesticTradingSessionState } from "../../../core/utils/date";
import { messaging } from "../../../shared/firestore/admin";
import { evaluateAlert } from "../domain/evaluateAlert";
import { type UserAlertSettings, DEFAULT_USER_ALERT_SETTINGS } from "../../../shared/dto/userAlertSettings";
import { listDeviceTokens } from "../../watchlist/data/deviceTokenRepository";
import {
  ensureAlertTrackingIndexes,
  listAlertSubscriptionsBySymbol,
  listTrackedSymbols,
  type AlertSubscriptionItem,
} from "../data/alertSubscriptionRepository";
import {
  listQuoteCacheBySymbols,
  upsertQuoteCacheItems,
  type QuoteCacheItem,
} from "../../quotes/data/quoteCacheRepository";
import {
  alertSubscriberDoc,
  alertEventsCollection,
  userAlertSettingsDoc,
} from "../../../shared/firestore/collections";
import { db } from "../../../shared/firestore/admin";
import type { QuotePriceResult } from "../../../clients/kis/kisClient";

const ALERT_COOLDOWN_MS = 24 * 60 * 60 * 1000;

interface SweepWatchlistItem {
  uid: string;
  data: AlertSubscriptionItem;
}

interface RunPriceAlertSweepJobOptions {
  persist: boolean;
  sendNotifications: boolean;
}

export const runPriceAlertSweep = onSchedule(
  {
    region: APP_REGION,
    schedule: PRICE_ALERT_SCHEDULE,
    timeZone: "Asia/Seoul",
    secrets: [KIS_APP_KEY, KIS_APP_SECRET],
  },
  async () => {
    await runPriceAlertSweepJob({
      persist: true,
      sendNotifications: true,
    });
  },
);

async function runPriceAlertSweepJob(
  options: RunPriceAlertSweepJobOptions,
): Promise<{
  watchlistCount: number;
  quoteCount: number;
  processedCount: number;
  triggeredCount: number;
}> {
  const { persist, sendNotifications } = options;
  const sessionState = getDomesticTradingSessionState();
  logger.info("runPriceAlertSweep starting", {
    schedule: PRICE_ALERT_SCHEDULE,
    persist,
    sendNotifications,
    sessionState,
  });

  if (!sessionState.active) {
    logger.info("runPriceAlertSweep skipped outside domestic trading session", {
      schedule: PRICE_ALERT_SCHEDULE,
      persist,
      sendNotifications,
      sessionState,
    });

    return {
      watchlistCount: 0,
      quoteCount: 0,
      processedCount: 0,
      triggeredCount: 0,
    };
  }

  await ensureAlertTrackingIndexes();
  const trackedSymbols = await listTrackedSymbols();
  const stockSymbols = trackedSymbols
    .map((item) => item.stockSymbol)
    .filter((value): value is string => typeof value === "string" && value.length > 0);

  logger.info("runPriceAlertSweep triggered", {
    schedule: PRICE_ALERT_SCHEDULE,
    watchlistCount: trackedSymbols.reduce(
      (count, item) => count + item.alertSubscriberCount,
      0,
    ),
    uniqueStockSymbols: stockSymbols,
  });

  if (stockSymbols.length === 0) {
    return {
      watchlistCount: trackedSymbols.reduce(
        (count, item) => count + item.alertSubscriberCount,
        0,
      ),
      quoteCount: 0,
      processedCount: 0,
      triggeredCount: 0,
    };
  }

  const previousQuoteCache = await listQuoteCacheBySymbols(stockSymbols);
  const { quotes, errors: quoteErrors } = await fetchQuotesBySymbol(stockSymbols);
  if (persist) {
    await upsertQuoteCacheItems(quotes);
  }
  const settingsCache = new Map<string, UserAlertSettings>();
  const changedSymbols = stockSymbols.filter((stockSymbol) =>
    hasMeaningfulQuoteChange(previousQuoteCache.get(stockSymbol), quotes.get(stockSymbol)),
  );
  let processedCount = 0;
  let triggeredCount = 0;

  for (const stockSymbol of changedSymbols) {
    const quote = quotes.get(stockSymbol);
    if (!quote) {
      logger.warn("runPriceAlertSweep skipped item without quote", {
        stockSymbol,
        error: quoteErrors.get(stockSymbol) ?? "unknown",
      });
      continue;
    }

    const watchlistItems = (await listAlertSubscriptionsBySymbol(stockSymbol)).map((item) => ({
      uid: item.uid,
      data: item,
    }));

    for (const item of watchlistItems) {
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
        canTriggerRiseAgain(
          item.data.lastRiseAlertTriggeredAt,
          item.data.lastRiseAlertReferencePrice,
          nextLowest,
        );
      const dropAlertContext = getDropAlertContext({
        currentPrice,
        highestPriceSinceOwned: nextHighest,
        lastDropAlertReferencePrice: item.data.lastDropAlertReferencePrice,
        dropThresholdPercent: settings.dropThresholdPercent,
      });
      const shouldTriggerDrop =
        evaluation.shouldTriggerDrop &&
        dropAlertContext.shouldTrigger;

      const nextWatchlistState = {
        lowestPriceSinceAdded: nextLowest,
        highestPriceSinceOwned: nextHighest,
        lastRiseAlertTriggeredAt: shouldTriggerRise
          ? quote.asOf
          : item.data.lastRiseAlertTriggeredAt,
        lastRiseAlertReferencePrice: shouldTriggerRise
          ? nextLowest
          : normalizeOptionalNumber(item.data.lastRiseAlertReferencePrice),
        lastDropAlertTriggeredAt: shouldTriggerDrop
          ? quote.asOf
          : item.data.lastDropAlertTriggeredAt,
        lastDropAlertReferencePrice: shouldTriggerDrop
          ? currentPrice
          : normalizeOptionalNumber(item.data.lastDropAlertReferencePrice),
      };
      const shouldPersistWatchlistUpdate = hasWatchlistTrackingChanges(
        item.data,
        nextWatchlistState,
      );
      const batch = db.batch();

      if (shouldPersistWatchlistUpdate) {
        applyWatchlistUpdate(batch, item, nextWatchlistState);
      }

      const pendingNotifications: Array<ReturnType<typeof sendPriceAlertNotification>> = [];

      if (settings.notificationsEnabled && sendNotifications) {
        if (shouldTriggerRise) {
          const eventRef = addAlertEvent(batch, item.uid, {
            stockSymbol: item.data.stockSymbol,
            direction: "rise",
            triggerPrice: currentPrice,
            referencePrice: nextLowest,
            thresholdPercent: settings.riseThresholdPercent,
            triggeredAt: quote.asOf,
          });
          pendingNotifications.push(
            sendPriceAlertNotification(item.uid, {
              stockName: item.data.stockName,
              stockSymbol: item.data.stockSymbol,
              direction: "rise",
              triggerPrice: currentPrice,
              referencePrice: nextLowest,
              isAdditional: false,
              thresholdPercent: settings.riseThresholdPercent,
              eventRefPath: eventRef.path,
            }),
          );
          triggeredCount += 1;
        }

        if (shouldTriggerDrop) {
          const eventRef = addAlertEvent(batch, item.uid, {
            stockSymbol: item.data.stockSymbol,
            direction: "drop",
            triggerPrice: currentPrice,
            referencePrice: dropAlertContext.referencePrice,
            thresholdPercent: settings.dropThresholdPercent,
            triggeredAt: quote.asOf,
          });
          pendingNotifications.push(
            sendPriceAlertNotification(item.uid, {
              stockName: item.data.stockName,
              stockSymbol: item.data.stockSymbol,
              direction: "drop",
              triggerPrice: currentPrice,
              referencePrice: dropAlertContext.referencePrice,
              isAdditional: dropAlertContext.isAdditional,
              thresholdPercent: settings.dropThresholdPercent,
              eventRefPath: eventRef.path,
            }),
          );
          triggeredCount += 1;
        }
      }

      const shouldCommitBatch =
        persist &&
        (shouldPersistWatchlistUpdate || pendingNotifications.length > 0);

      if (shouldCommitBatch) {
        await batch.commit();
      }

      if (shouldCommitBatch && pendingNotifications.length > 0) {
        await Promise.allSettled(pendingNotifications);
      }

      processedCount += 1;
    }
  }

  logger.info("runPriceAlertSweep completed", {
    processedCount,
    triggeredCount,
    quoteCount: quotes.size,
    persist,
    sendNotifications,
  });

  return {
    watchlistCount: trackedSymbols.reduce(
      (count, item) => count + item.alertSubscriberCount,
      0,
    ),
    quoteCount: quotes.size,
    processedCount,
    triggeredCount,
  };
}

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

async function fetchQuotesBySymbol(
  stockSymbols: string[],
): Promise<{
  quotes: Map<string, Awaited<ReturnType<typeof fetchDomesticQuotePrice>>>;
  errors: Map<string, string>;
}> {
  const errors = new Map<string, string>();
  const quoteEntries: Array<
    readonly [string, Awaited<ReturnType<typeof fetchDomesticQuotePrice>>] | null
  > = [];

  for (const stockSymbol of stockSymbols) {
    try {
      const quote = await fetchDomesticQuotePrice({
        appKey: KIS_APP_KEY.value(),
        appSecret: KIS_APP_SECRET.value(),
        stockSymbol,
      });

      quoteEntries.push([stockSymbol, quote] as const);
    } catch (error) {
      const message = error instanceof Error ? error.message : "unknown";
      errors.set(stockSymbol, message);
      logger.warn("runPriceAlertSweep quote fetch failed", {
        stockSymbol,
        error: message,
      });
      quoteEntries.push(null);
    }
  }

  return {
    quotes: new Map(
      quoteEntries.filter(
        (entry): entry is readonly [string, Awaited<ReturnType<typeof fetchDomesticQuotePrice>>] =>
          entry !== null,
      ),
    ),
    errors,
  };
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

function canTriggerRiseAgain(
  lastTriggeredAt: string | null,
  lastReferencePrice: number | null,
  currentReferencePrice: number | null,
): boolean {
  if (!lastTriggeredAt) {
    return true;
  }

  if (
    lastReferencePrice !== null &&
    currentReferencePrice !== null &&
    currentReferencePrice > lastReferencePrice
  ) {
    return true;
  }

  const lastTriggeredMs = Date.parse(lastTriggeredAt);
  if (Number.isNaN(lastTriggeredMs)) {
    return true;
  }

  return Date.now() - lastTriggeredMs >= ALERT_COOLDOWN_MS;
}

function getDropAlertContext(input: {
  currentPrice: number;
  highestPriceSinceOwned: number | null;
  lastDropAlertReferencePrice: number | null;
  dropThresholdPercent: number;
}): {
  referencePrice: number | null;
  isAdditional: boolean;
  shouldTrigger: boolean;
} {
  const referencePrice = resolveDropReferencePrice(
    input.highestPriceSinceOwned,
    input.lastDropAlertReferencePrice,
  );

  if (referencePrice === null || referencePrice <= 0) {
    return {
      referencePrice,
      isAdditional: false,
      shouldTrigger: false,
    };
  }

  return {
    referencePrice,
    isAdditional:
      input.lastDropAlertReferencePrice !== null &&
      referencePrice === input.lastDropAlertReferencePrice,
    shouldTrigger:
      input.currentPrice <= referencePrice * (1 - input.dropThresholdPercent / 100),
  };
}

function resolveDropReferencePrice(
  highestPriceSinceOwned: number | null,
  lastDropAlertReferencePrice: number | null,
): number | null {
  if (highestPriceSinceOwned !== null && highestPriceSinceOwned > 0) {
    if (
      lastDropAlertReferencePrice === null ||
      lastDropAlertReferencePrice <= 0 ||
      highestPriceSinceOwned > lastDropAlertReferencePrice
    ) {
      return highestPriceSinceOwned;
    }
  }

  return normalizeOptionalNumber(lastDropAlertReferencePrice);
}

function applyWatchlistUpdate(
  batch: WriteBatch,
  item: SweepWatchlistItem,
  next: {
    lowestPriceSinceAdded: number;
    highestPriceSinceOwned: number | null;
    lastRiseAlertTriggeredAt: string | null;
    lastRiseAlertReferencePrice: number | null;
    lastDropAlertTriggeredAt: string | null;
    lastDropAlertReferencePrice: number | null;
  },
): void {
  batch.set(
    db.doc(`watchlists/${item.uid}/items/${item.data.stockSymbol}`),
    {
      lowestPriceSinceAdded: next.lowestPriceSinceAdded,
      highestPriceSinceOwned: next.highestPriceSinceOwned,
      lastRiseAlertTriggeredAt: next.lastRiseAlertTriggeredAt,
      lastRiseAlertReferencePrice: next.lastRiseAlertReferencePrice,
      lastDropAlertTriggeredAt: next.lastDropAlertTriggeredAt,
      lastDropAlertReferencePrice: next.lastDropAlertReferencePrice,
    },
    { merge: true },
  );

  batch.set(
    alertSubscriberDoc(item.data.stockSymbol, item.uid),
    {
      uid: item.uid,
      stockSymbol: item.data.stockSymbol,
      stockName: item.data.stockName,
      averagePurchasePrice: item.data.averagePurchasePrice,
      lowestPriceSinceAdded: next.lowestPriceSinceAdded,
      highestPriceSinceOwned: next.highestPriceSinceOwned,
      lastRiseAlertTriggeredAt: next.lastRiseAlertTriggeredAt,
      lastRiseAlertReferencePrice: next.lastRiseAlertReferencePrice,
      lastDropAlertTriggeredAt: next.lastDropAlertTriggeredAt,
      lastDropAlertReferencePrice: next.lastDropAlertReferencePrice,
      updatedAt: new Date().toISOString(),
    } satisfies AlertSubscriptionItem,
    { merge: true },
  );
}

function hasWatchlistTrackingChanges(
  current: AlertSubscriptionItem,
  next: {
    lowestPriceSinceAdded: number;
    highestPriceSinceOwned: number | null;
    lastRiseAlertTriggeredAt: string | null;
    lastRiseAlertReferencePrice: number | null;
    lastDropAlertTriggeredAt: string | null;
    lastDropAlertReferencePrice: number | null;
  },
): boolean {
  return (
    current.lowestPriceSinceAdded !== next.lowestPriceSinceAdded ||
    current.highestPriceSinceOwned !== next.highestPriceSinceOwned ||
    current.lastRiseAlertTriggeredAt !== next.lastRiseAlertTriggeredAt ||
    current.lastRiseAlertReferencePrice !== next.lastRiseAlertReferencePrice ||
    current.lastDropAlertTriggeredAt !== next.lastDropAlertTriggeredAt ||
    current.lastDropAlertReferencePrice !== next.lastDropAlertReferencePrice
  );
}

function hasMeaningfulQuoteChange(
  previous: QuoteCacheItem | undefined,
  next: QuotePriceResult | undefined,
): boolean {
  if (!next) {
    return false;
  }

  if (!previous) {
    return true;
  }

  return previous.currentPrice !== next.currentPrice;
}

function normalizeOptionalNumber(value: number | null | undefined): number | null {
  return value ?? null;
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
    referencePrice: number | null;
    isAdditional: boolean;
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

  const directionText = input.direction === "rise"
    ? "상승"
    : input.isAdditional
      ? "추가 하락"
      : "하락";
  const title = `${input.stockName} ${directionText} 알림`;
  const body = buildNotificationBody(input);
  const response = await messaging.sendEachForMulticast({
    tokens,
    notification: {
      title,
      body,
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

function buildNotificationBody(input: {
  stockName: string;
  stockSymbol: string;
  direction: "rise" | "drop";
  triggerPrice: number;
  referencePrice: number | null;
  isAdditional: boolean;
  thresholdPercent: number;
}): string {
  const stockLabel = `${input.stockName}(${input.stockSymbol})`;
  const currentPriceText = formatPrice(input.triggerPrice);

  if (input.referencePrice === null || input.referencePrice <= 0) {
    return `${stockLabel} 현재가 ${currentPriceText}입니다.`;
  }

  const referencePriceText = formatPrice(input.referencePrice);
  const changeAmountText = formatPrice(Math.max(0, input.referencePrice - input.triggerPrice));
  const changePercentText = trimPercent(
    Math.max(0, ((input.referencePrice - input.triggerPrice) / input.referencePrice) * 100),
  );

  if (input.direction === "rise") {
    return (
      `${stockLabel} 등록 후 최저가 ${referencePriceText} 대비 ` +
      `${trimPercent(input.thresholdPercent)}% 이상 상승해 현재 ${currentPriceText}입니다.`
    );
  }

  if (input.isAdditional) {
    return (
      `${stockLabel} 직전 알림 기준가 ${referencePriceText} 대비 ` +
      `${changePercentText}%(${changeAmountText}) 추가 하락해 현재 ${currentPriceText}입니다.`
    );
  }

  return (
    `${stockLabel} 보유 후 최고가 ${referencePriceText} 대비 ` +
    `${changePercentText}%(${changeAmountText}) 하락해 현재 ${currentPriceText}입니다.`
  );
}

function trimPercent(value: number): string {
  const fixed = value.toFixed(2);
  return fixed.replace(/\.?0+$/, "");
}
