import test from "node:test";
import assert from "node:assert/strict";

import {
  buildStockAnalysisSection,
  buildTrendQuery,
  buildTrendSummary,
  normalizeTrendRows,
  toKstDateString,
  KIS_ANALYSIS_ENDPOINTS,
} from "./stockAnalysisSnapshotParser";

test("normalizeTrendRows sorts latest rows first", () => {
  const rows = normalizeTrendRows({
    output1: [
      { stck_bsop_date: "20240501", frgn_ntby_qty: "10" },
      { stck_bsop_date: "20240503", frgn_ntby_qty: "20" },
    ],
  });

  assert.equal(rows[0]?.date, "20240503");
});

test("buildTrendSummary summarizes metrics", () => {
  const summary = buildTrendSummary("샘플", {
    date: "20240503",
    metrics: [{ label: "외국인", value: "+10주" }],
    raw: {},
  });

  assert.equal(summary, "외국인 +10주");
});

test("buildStockAnalysisSection returns null when there are no rows", () => {
  const section = buildStockAnalysisSection({
    endpoint: KIS_ANALYSIS_ENDPOINTS.programTradeByStock,
    response: {},
    fetchedAt: new Date("2026-05-17T00:00:00.000Z"),
  });

  assert.equal(section, null);
});

test("buildTrendQuery maps known endpoints", () => {
  const query = buildTrendQuery(
    KIS_ANALYSIS_ENDPOINTS.investorTradeByStockDaily,
    "005930",
    "20260517",
  );

  assert.equal(query.FID_INPUT_ISCD, "005930");
  assert.equal(query.FID_INPUT_DATE_1, "20260517");
});

test("toKstDateString converts UTC date into KST date", () => {
  assert.equal(toKstDateString(new Date("2026-05-17T00:00:00.000Z")), "20260517");
});
