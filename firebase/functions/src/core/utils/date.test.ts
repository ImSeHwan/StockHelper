import test from "node:test";
import assert from "node:assert/strict";

import { getDomesticTradingSessionState } from "./date";

test("getDomesticTradingSessionState marks weekday regular session as active", () => {
  const state = getDomesticTradingSessionState(new Date("2026-05-17T01:00:00.000Z"));

  assert.equal(state.active, true);
  assert.equal(state.reason, "session");
  assert.equal(state.sessionName, "regular");
  assert.equal(state.kstDate, "2026-05-17");
});

test("getDomesticTradingSessionState marks weekend as inactive", () => {
  const state = getDomesticTradingSessionState(new Date("2026-05-16T01:00:00.000Z"));

  assert.equal(state.active, false);
  assert.equal(state.reason, "weekend");
});
