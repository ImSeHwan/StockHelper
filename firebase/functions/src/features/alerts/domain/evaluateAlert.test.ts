import test from "node:test";
import assert from "node:assert/strict";

import { evaluateAlert } from "./evaluateAlert";

test("evaluateAlert triggers rise without average purchase price", () => {
  const result = evaluateAlert({
    currentPrice: 110,
    lowestPriceSinceAdded: 100,
    riseThresholdPercent: 10,
    dropThresholdPercent: 10,
  });

  assert.equal(result.shouldTriggerRise, true);
  assert.equal(result.shouldTriggerDrop, false);
});

test("evaluateAlert triggers drop with average purchase price", () => {
  const result = evaluateAlert({
    currentPrice: 90,
    highestPriceSinceOwned: 100,
    averagePurchasePrice: 95,
    riseThresholdPercent: 10,
    dropThresholdPercent: 10,
  });

  assert.equal(result.shouldTriggerRise, false);
  assert.equal(result.shouldTriggerDrop, true);
});
