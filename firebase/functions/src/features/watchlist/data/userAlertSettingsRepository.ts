import {
  DEFAULT_USER_ALERT_SETTINGS,
  type UserAlertSettings,
} from "../../../shared/dto/userAlertSettings";
import { userAlertSettingsDoc } from "../../../shared/firestore/collections";

export async function getUserAlertSettings(uid: string): Promise<UserAlertSettings> {
  const snapshot = await userAlertSettingsDoc(uid).get();
  const existing = snapshot.data() as UserAlertSettings | undefined;

  if (existing) {
    return existing;
  }

  const defaults = buildDefaultUserAlertSettings();
  await userAlertSettingsDoc(uid).set(defaults, { merge: true });
  return defaults;
}

export async function updateUserAlertSettings(
  uid: string,
  input: Partial<Pick<UserAlertSettings, "riseThresholdPercent" | "dropThresholdPercent" | "notificationsEnabled">>,
): Promise<UserAlertSettings> {
  const current = await getUserAlertSettings(uid);
  const next: UserAlertSettings = {
    riseThresholdPercent: input.riseThresholdPercent ?? current.riseThresholdPercent,
    dropThresholdPercent: input.dropThresholdPercent ?? current.dropThresholdPercent,
    notificationsEnabled: input.notificationsEnabled ?? current.notificationsEnabled,
    updatedAt: new Date().toISOString(),
  };

  await userAlertSettingsDoc(uid).set(next, { merge: true });
  return next;
}

function buildDefaultUserAlertSettings(): UserAlertSettings {
  return {
    riseThresholdPercent: DEFAULT_USER_ALERT_SETTINGS.riseThresholdPercent,
    dropThresholdPercent: DEFAULT_USER_ALERT_SETTINGS.dropThresholdPercent,
    notificationsEnabled: DEFAULT_USER_ALERT_SETTINGS.notificationsEnabled,
    updatedAt: new Date().toISOString(),
  };
}

