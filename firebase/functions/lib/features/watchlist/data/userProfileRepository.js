"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ensureUserProfile = ensureUserProfile;
const collections_1 = require("../../../shared/firestore/collections");
async function ensureUserProfile(request) {
    const auth = request.auth;
    if (!auth) {
        throw new Error("Authentication is required.");
    }
    const docRef = (0, collections_1.userDoc)(auth.uid);
    const snapshot = await docRef.get();
    const now = new Date().toISOString();
    const existing = snapshot.data();
    const profile = {
        email: auth.token.email ?? existing?.email ?? null,
        displayName: auth.token.name ?? existing?.displayName ?? null,
        createdAt: existing?.createdAt ?? now,
        lastLoginAt: now,
    };
    await docRef.set(profile, { merge: true });
    return profile;
}
