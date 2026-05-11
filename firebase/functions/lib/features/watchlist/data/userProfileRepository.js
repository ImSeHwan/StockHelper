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
    const nextProfile = {
        email: auth.token.email ?? existing?.email ?? null,
        displayName: auth.token.name ?? existing?.displayName ?? null,
        createdAt: existing?.createdAt ?? now,
    };
    if (!existing) {
        await docRef.set(nextProfile, { merge: true });
        return nextProfile;
    }
    const hasChanges = existing.email !== nextProfile.email ||
        existing.displayName !== nextProfile.displayName ||
        existing.createdAt !== nextProfile.createdAt;
    if (hasChanges) {
        await docRef.set(nextProfile, { merge: true });
    }
    return {
        email: nextProfile.email,
        displayName: nextProfile.displayName,
        createdAt: nextProfile.createdAt,
    };
}
