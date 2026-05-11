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
  const nextProfile: UserProfile = {
    email: auth.token.email ?? existing?.email ?? null,
    displayName: auth.token.name ?? existing?.displayName ?? null,
    createdAt: existing?.createdAt ?? now,
  };

  if (!existing) {
    await docRef.set(nextProfile, { merge: true });
    return nextProfile;
  }

  const hasChanges =
    existing.email !== nextProfile.email ||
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
