"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_test_1 = __importDefault(require("node:test"));
const strict_1 = __importDefault(require("node:assert/strict"));
const stockAnalysisSnapshotParser_1 = require("./stockAnalysisSnapshotParser");
(0, node_test_1.default)("normalizeTrendRows sorts latest rows first", () => {
    const rows = (0, stockAnalysisSnapshotParser_1.normalizeTrendRows)({
        output1: [
            { stck_bsop_date: "20240501", frgn_ntby_qty: "10" },
            { stck_bsop_date: "20240503", frgn_ntby_qty: "20" },
        ],
    });
    strict_1.default.equal(rows[0]?.date, "20240503");
});
(0, node_test_1.default)("buildTrendSummary summarizes metrics", () => {
    const summary = (0, stockAnalysisSnapshotParser_1.buildTrendSummary)("샘플", {
        date: "20240503",
        metrics: [{ label: "외국인", value: "+10주" }],
        raw: {},
    });
    strict_1.default.equal(summary, "외국인 +10주");
});
(0, node_test_1.default)("buildStockAnalysisSection returns null when there are no rows", () => {
    const section = (0, stockAnalysisSnapshotParser_1.buildStockAnalysisSection)({
        endpoint: stockAnalysisSnapshotParser_1.KIS_ANALYSIS_ENDPOINTS.programTradeByStock,
        response: {},
        fetchedAt: new Date("2026-05-17T00:00:00.000Z"),
    });
    strict_1.default.equal(section, null);
});
(0, node_test_1.default)("buildTrendQuery maps known endpoints", () => {
    const query = (0, stockAnalysisSnapshotParser_1.buildTrendQuery)(stockAnalysisSnapshotParser_1.KIS_ANALYSIS_ENDPOINTS.investorTradeByStockDaily, "005930", "20260517");
    strict_1.default.equal(query.FID_INPUT_ISCD, "005930");
    strict_1.default.equal(query.FID_INPUT_DATE_1, "20260517");
});
(0, node_test_1.default)("toKstDateString converts UTC date into KST date", () => {
    strict_1.default.equal((0, stockAnalysisSnapshotParser_1.toKstDateString)(new Date("2026-05-17T00:00:00.000Z")), "20260517");
});
