"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_test_1 = __importDefault(require("node:test"));
const strict_1 = __importDefault(require("node:assert/strict"));
const priceAlertSweepLogic_1 = require("./priceAlertSweepLogic");
(0, node_test_1.default)("deriveLowestPrice prefers the smaller positive price", () => {
    strict_1.default.equal((0, priceAlertSweepLogic_1.deriveLowestPrice)(120, 110), 110);
    strict_1.default.equal((0, priceAlertSweepLogic_1.deriveLowestPrice)(null, 110), 110);
});
(0, node_test_1.default)("deriveHighestPrice tracks the larger price when average purchase exists", () => {
    strict_1.default.equal((0, priceAlertSweepLogic_1.deriveHighestPrice)(100, 120, 130), 130);
    strict_1.default.equal((0, priceAlertSweepLogic_1.deriveHighestPrice)(null, 120, 130), 120);
});
(0, node_test_1.default)("canTriggerRiseAgain respects cooldown and reference change", () => {
    const now = Date.parse("2026-05-17T12:00:00.000Z");
    strict_1.default.equal((0, priceAlertSweepLogic_1.canTriggerRiseAgain)(null, null, 100, now), true);
    strict_1.default.equal((0, priceAlertSweepLogic_1.canTriggerRiseAgain)("2026-05-17T11:59:30.000Z", 100, 100, now), false);
    strict_1.default.equal((0, priceAlertSweepLogic_1.canTriggerRiseAgain)("2026-05-16T10:00:00.000Z", 100, 100, now), true);
    strict_1.default.equal((0, priceAlertSweepLogic_1.canTriggerRiseAgain)("2026-05-17T11:59:30.000Z", 100, 101, now), true);
    strict_1.default.equal(priceAlertSweepLogic_1.ALERT_COOLDOWN_MS, 24 * 60 * 60 * 1000);
});
(0, node_test_1.default)("getDropAlertContext computes additional drop notifications", () => {
    const context = (0, priceAlertSweepLogic_1.getDropAlertContext)({
        currentPrice: 90,
        highestPriceSinceOwned: 100,
        lastDropAlertReferencePrice: 100,
        dropThresholdPercent: 10,
    });
    strict_1.default.equal(context.shouldTrigger, true);
    strict_1.default.equal(context.isAdditional, true);
    strict_1.default.equal(context.referencePrice, 100);
});
(0, node_test_1.default)("buildPriceAlertNotificationBody renders human readable messages", () => {
    const body = (0, priceAlertSweepLogic_1.buildPriceAlertNotificationBody)({
        stockName: "테스트",
        stockSymbol: "123456",
        direction: "drop",
        triggerPrice: 90,
        referencePrice: 100,
        isAdditional: false,
        thresholdPercent: 10,
    });
    strict_1.default.match(body, /테스트\(123456\)/);
    strict_1.default.match(body, /하락/);
});
