import type { CallableRequest } from "firebase-functions/v2/https";

import type { UserProfile } from "../../../shared/dto/userProfile";
import { userDoc } from "../../../shared/firestore/collections";

export async function ensureUserProfile(request: CallableRequest<unknown>): Promise<UserProfile> {
  const auth = request.auth;
  if (!auth) {
    throw new Error("Authentication is required.");
  }

  const docRef = userDoc(auth.uid);
  const snapshot = await docRef.get();
  const now = new Date().toISOString();
  const existing = snapshot.data() as UserProfile | undefined;

  const profile: UserProfile = {
    email: auth.token.email ?? existing?.email ?? null,
    displayName: auth.token.name ?? existing?.displayName ?? null,
    createdAt: existing?.createdAt ?? now,
    lastLoginAt: now,
  };

  await docRef.set(profile, { merge: true });
  return profile;
}

