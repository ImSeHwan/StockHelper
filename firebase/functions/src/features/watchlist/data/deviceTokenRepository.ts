import type { DeviceToken } from "../../../shared/dto/deviceToken";
import { deviceTokenDoc, deviceTokensCollection } from "../../../shared/firestore/collections";

export async function upsertDeviceToken(
  uid: string,
  input: {
    token: string;
    platform: string;
  },
): Promise<DeviceToken> {
  const now = new Date().toISOString();
  const docRef = deviceTokenDoc(uid, input.token);
  const snapshot = await docRef.get();
  const existing = snapshot.data() as DeviceToken | undefined;

  const next: DeviceToken = {
    token: input.token,
    platform: input.platform,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };

  await docRef.set(next, { merge: true });
  return next;
}

export async function listDeviceTokens(uid: string): Promise<DeviceToken[]> {
  const snapshot = await deviceTokensCollection(uid).get();
  return snapshot.docs.map((doc) => doc.data() as DeviceToken);
}
