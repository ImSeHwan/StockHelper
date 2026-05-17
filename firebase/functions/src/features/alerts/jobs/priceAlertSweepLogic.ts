import { type AlertSubscriptionItem } from "../data/alertSubscriptionRepository";
import type { QuoteCacheItem } from "../../quotes/data/quoteCacheRepository";
import type { QuotePriceResult } from "../../../clients/kis/kisClient";

export const ALERT_COOLDOWN_MS = 24 * 60 * 60 * 1000;

export interface SweepWatchlistItem {
  uid: string;
  data: AlertSubscriptionItem;
}

export interface NextAlertState {
  lowestPriceSinceAdded: number;
  highestPriceSinceOwned: number | null;
  lastRiseAlertTriggeredAt: string | null;
  lastRiseAlertReferencePrice: number | null;
  lastDropAlertTriggeredAt: string | null;
  lastDropAlertReferencePrice: number | null;
}

export interface DropAlertContext {
  referencePrice: number | null;
  isAdditional: boolean;
  shouldTrigger: boolean;
}

export function deriveLowestPrice(
  existingLowest: number | null,
  currentPrice: number,
): number {
  if (existingLowest === null || existingLowest <= 0) {
    return currentPrice;
  }

  return Math.min(existingLowest, currentPrice);
}

export function deriveHighestPrice(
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

export function canTriggerRiseAgain(
  lastTriggeredAt: string | null,
  lastReferencePrice: number | null,
  currentReferencePrice: number | null,
  now = Date.now(),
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

  return now - lastTriggeredMs >= ALERT_COOLDOWN_MS;
}

export function getDropAlertContext(input: {
  currentPrice: number;
  highestPriceSinceOwned: number | null;
  lastDropAlertReferencePrice: number | null;
  dropThresholdPercent: number;
}): DropAlertContext {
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

export function resolveDropReferencePrice(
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

export function hasMeaningfulQuoteChange(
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

export function normalizeOptionalNumber(value: number | null | undefined): number | null {
  return value ?? null;
}

export function nextAlertState(input: {
  item: AlertSubscriptionItem;
  quote: QuotePriceResult;
  shouldTriggerRise: boolean;
  shouldTriggerDrop: boolean;
  dropAlertContext: DropAlertContext;
  nextLowest: number;
  nextHighest: number | null;
}): NextAlertState {
  return {
    lowestPriceSinceAdded: input.nextLowest,
    highestPriceSinceOwned: input.nextHighest,
    lastRiseAlertTriggeredAt: input.shouldTriggerRise
      ? input.quote.asOf
      : input.item.lastRiseAlertTriggeredAt,
    lastRiseAlertReferencePrice: input.shouldTriggerRise
      ? input.nextLowest
      : normalizeOptionalNumber(input.item.lastRiseAlertReferencePrice),
    lastDropAlertTriggeredAt: input.shouldTriggerDrop
      ? input.quote.asOf
      : input.item.lastDropAlertTriggeredAt,
    lastDropAlertReferencePrice: input.shouldTriggerDrop
      ? input.quote.currentPrice
      : normalizeOptionalNumber(input.item.lastDropAlertReferencePrice),
  };
}

export function buildPriceAlertNotificationBody(input: {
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

export function formatPrice(value: number): string {
  return `${Math.round(value).toLocaleString("ko-KR")}원`;
}

export function trimPercent(value: number): string {
  const fixed = value.toFixed(2);
  return fixed.replace(/\.?0+$/, "");
}
