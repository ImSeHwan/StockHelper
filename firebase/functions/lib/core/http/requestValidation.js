"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.normalizeTrimmedString = normalizeTrimmedString;
exports.requireTrimmedString = requireTrimmedString;
exports.requireNonNegativeNumber = requireNonNegativeNumber;
const https_1 = require("firebase-functions/v2/https");
function normalizeTrimmedString(value) {
    if (typeof value !== "string") {
        return undefined;
    }
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : undefined;
}
function requireTrimmedString(value, fieldName) {
    const normalized = normalizeTrimmedString(value);
    if (!normalized) {
        throw new https_1.HttpsError("invalid-argument", `${fieldName} is required.`);
    }
    return normalized;
}
function requireNonNegativeNumber(value, fieldName) {
    if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
        throw new https_1.HttpsError("invalid-argument", `${fieldName} must be >= 0.`);
    }
    return value;
}
