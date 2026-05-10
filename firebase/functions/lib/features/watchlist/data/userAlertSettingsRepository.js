"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getUserAlertSettings = getUserAlertSettings;
exports.updateUserAlertSettings = updateUserAlertSettings;
const userAlertSettings_1 = require("../../../shared/dto/userAlertSettings");
const collections_1 = require("../../../shared/firestore/collections");
async function getUserAlertSettings(uid) {
    const snapshot = await (0, collections_1.userAlertSettingsDoc)(uid).get();
    const existing = snapshot.data();
    if (existing) {
        return existing;
    }
    const defaults = buildDefaultUserAlertSettings();
    await (0, collections_1.userAlertSettingsDoc)(uid).set(defaults, { merge: true });
    return defaults;
}
async function updateUserAlertSettings(uid, input) {
    const current = await getUserAlertSettings(uid);
    const next = {
        riseThresholdPercent: input.riseThresholdPercent ?? current.riseThresholdPercent,
        dropThresholdPercent: input.dropThresholdPercent ?? current.dropThresholdPercent,
        notificationsEnabled: input.notificationsEnabled ?? current.notificationsEnabled,
        updatedAt: new Date().toISOString(),
    };
    await (0, collections_1.userAlertSettingsDoc)(uid).set(next, { merge: true });
    return next;
}
function buildDefaultUserAlertSettings() {
    return {
        riseThresholdPercent: userAlertSettings_1.DEFAULT_USER_ALERT_SETTINGS.riseThresholdPercent,
        dropThresholdPercent: userAlertSettings_1.DEFAULT_USER_ALERT_SETTINGS.dropThresholdPercent,
        notificationsEnabled: userAlertSettings_1.DEFAULT_USER_ALERT_SETTINGS.notificationsEnabled,
        updatedAt: new Date().toISOString(),
    };
}
