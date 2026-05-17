import test from "node:test";
import assert from "node:assert/strict";

import {
  ALERT_COOLDOWN_MS,
  buildPriceAlertNotificationBody,
  canTriggerRiseAgain,
  deriveHighestPrice,
  deriveLowestPrice,
  getDropAlertContext,
} from "./priceAlertSweepLogic";

test("deriveLowestPrice prefers the smaller positive price", () => {
  assert.equal(deriveLowestPrice(120, 110), 110);
  assert.equal(deriveLowestPrice(null, 110), 110);
});

test("deriveHighestPrice tracks the larger price when average purchase exists", () => {
  assert.equal(deriveHighestPrice(100, 120, 130), 130);
  assert.equal(deriveHighestPrice(null, 120, 130), 120);
});

test("canTriggerRiseAgain respects cooldown and reference change", () => {
  const now = Date.parse("2026-05-17T12:00:00.000Z");

  assert.equal(canTriggerRiseAgain(null, null, 100, now), true);
  assert.equal(
    canTriggerRiseAgain("2026-05-17T11:59:30.000Z", 100, 100, now),
    false,
  );
  assert.equal(
    canTriggerRiseAgain("2026-05-16T10:00:00.000Z", 100, 100, now),
    true,
  );
  assert.equal(
    canTriggerRiseAgain("2026-05-17T11:59:30.000Z", 100, 101, now),
    true,
  );

  assert.equal(ALERT_COOLDOWN_MS, 24 * 60 * 60 * 1000);
});

test("getDropAlertContext computes additional drop notifications", () => {
  const context = getDropAlertContext({
    currentPrice: 90,
    highestPriceSinceOwned: 100,
    lastDropAlertReferencePrice: 100,
    dropThresholdPercent: 10,
  });

  assert.equal(context.shouldTrigger, true);
  assert.equal(context.isAdditional, true);
  assert.equal(context.referencePrice, 100);
});

test("buildPriceAlertNotificationBody renders human readable messages", () => {
  const body = buildPriceAlertNotificationBody({
    stockName: "테스트",
    stockSymbol: "123456",
    direction: "drop",
    triggerPrice: 90,
    referencePrice: 100,
    isAdditional: false,
    thresholdPercent: 10,
  });

  assert.match(body, /테스트\(123456\)/);
  assert.match(body, /하락/);
});
