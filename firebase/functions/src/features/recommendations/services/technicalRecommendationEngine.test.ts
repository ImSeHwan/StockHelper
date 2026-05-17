import assert from "node:assert/strict";
import test from "node:test";

import type { DailyCandle } from "../../analysis/domain/dailyCandle";
import { buildTechnicalRecommendation } from "./technicalRecommendationEngine";

test("buildTechnicalRecommendation returns null when there are not enough candles", () => {
  const candles = buildCandles(30);
  const recommendation = buildTechnicalRecommendation({
    stockSymbol: "000001",
    stockName: "샘플",
    market: "KOSPI",
    candles,
    currentPrice: 1000,
    marketCap: 1000000,
    updatedAt: "2026-05-17T00:00:00.000Z",
  });

  assert.equal(recommendation, null);
});

test("buildTechnicalRecommendation builds a ranked recommendation from stable candles", () => {
  const candles = buildCandles(120);
  const recommendation = buildTechnicalRecommendation({
    stockSymbol: "005930",
    stockName: "테스트전자",
    market: "KOSPI",
    candles,
    currentPrice: 1595,
    marketCap: 100000000,
    updatedAt: "2026-05-17T00:00:00.000Z",
  });

  assert.notEqual(recommendation, null);
  assert.equal(recommendation?.stockSymbol, "005930");
  assert.equal(Array.isArray(recommendation?.reasons), true);
  assert.equal(recommendation?.metrics.latestDate, candles.at(-1)?.date);
});

function buildCandles(length: number): DailyCandle[] {
  return Array.from({ length }, (_, index) => {
    const base = 1000 + (index * 5);
    const close =
      index >= length - 3
        ? base + 20
        : index == length - 4
          ? base - 15
          : base;

    return {
      date: `202501${(index + 1).toString().padStart(2, "0")}`,
      open: close - 5,
      high: close + 8,
      low: close - 10,
      close,
      volume: index >= length - 2 ? 20000 : 10000,
    };
  });
}
