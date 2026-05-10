export interface UserAlertSettings {
  riseThresholdPercent: number;
  dropThresholdPercent: number;
  notificationsEnabled: boolean;
  updatedAt: string;
}

export const DEFAULT_USER_ALERT_SETTINGS = {
  riseThresholdPercent: 10,
  dropThresholdPercent: 10,
  notificationsEnabled: true,
} as const;

