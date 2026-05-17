"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_test_1 = __importDefault(require("node:test"));
const strict_1 = __importDefault(require("node:assert/strict"));
const evaluateAlert_1 = require("./evaluateAlert");
(0, node_test_1.default)("evaluateAlert triggers rise without average purchase price", () => {
    const result = (0, evaluateAlert_1.evaluateAlert)({
        currentPrice: 110,
        lowestPriceSinceAdded: 100,
        riseThresholdPercent: 10,
        dropThresholdPercent: 10,
    });
    strict_1.default.equal(result.shouldTriggerRise, true);
    strict_1.default.equal(result.shouldTriggerDrop, false);
});
(0, node_test_1.default)("evaluateAlert triggers drop with average purchase price", () => {
    const result = (0, evaluateAlert_1.evaluateAlert)({
        currentPrice: 90,
        highestPriceSinceOwned: 100,
        averagePurchasePrice: 95,
        riseThresholdPercent: 10,
        dropThresholdPercent: 10,
    });
    strict_1.default.equal(result.shouldTriggerRise, false);
    strict_1.default.equal(result.shouldTriggerDrop, true);
});
