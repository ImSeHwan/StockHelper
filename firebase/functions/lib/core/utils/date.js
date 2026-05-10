"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.addMinutes = addMinutes;
exports.isExpired = isExpired;
function addMinutes(date, minutes) {
    return new Date(date.getTime() + minutes * 60 * 1000);
}
function isExpired(expiresAt, now = new Date()) {
    return expiresAt.getTime() <= now.getTime();
}
