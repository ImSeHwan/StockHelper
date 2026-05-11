"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.upsertDeviceToken = upsertDeviceToken;
exports.listDeviceTokens = listDeviceTokens;
const collections_1 = require("../../../shared/firestore/collections");
async function upsertDeviceToken(uid, input) {
    const now = new Date().toISOString();
    const docRef = (0, collections_1.deviceTokenDoc)(uid, input.token);
    const snapshot = await docRef.get();
    const existing = snapshot.data();
    const next = {
        token: input.token,
        platform: input.platform,
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
    };
    await docRef.set(next, { merge: true });
    return next;
}
async function listDeviceTokens(uid) {
    const snapshot = await (0, collections_1.deviceTokensCollection)(uid).get();
    return snapshot.docs.map((doc) => doc.data());
}
