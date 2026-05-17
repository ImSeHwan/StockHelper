"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_test_1 = __importDefault(require("node:test"));
const strict_1 = __importDefault(require("node:assert/strict"));
const date_1 = require("./date");
(0, node_test_1.default)("getDomesticTradingSessionState marks weekday regular session as active", () => {
    const state = (0, date_1.getDomesticTradingSessionState)(new Date("2026-05-17T01:00:00.000Z"));
    strict_1.default.equal(state.active, true);
    strict_1.default.equal(state.reason, "session");
    strict_1.default.equal(state.sessionName, "regular");
    strict_1.default.equal(state.kstDate, "2026-05-17");
});
(0, node_test_1.default)("getDomesticTradingSessionState marks weekend as inactive", () => {
    const state = (0, date_1.getDomesticTradingSessionState)(new Date("2026-05-16T01:00:00.000Z"));
    strict_1.default.equal(state.active, false);
    strict_1.default.equal(state.reason, "weekend");
});
