import { defineSecret } from "firebase-functions/params";

export const NAVER_NEWS_CLIENT_ID = defineSecret("NAVER_NEWS_CLIENT_ID");
export const NAVER_NEWS_CLIENT_SECRET = defineSecret("NAVER_NEWS_CLIENT_SECRET");
export const KIS_APP_KEY = defineSecret("KIS_APP_KEY");
export const KIS_APP_SECRET = defineSecret("KIS_APP_SECRET");

export const APP_REGION = "asia-northeast3";
export const NEWS_CACHE_TTL_MINUTES = 10;
export const PRICE_ALERT_SCHEDULE = "every 30 minutes";

