import { onCall, HttpsError } from "firebase-functions/v2/https";

import { APP_REGION } from "../../../config/env";
import { logger } from "../../../core/logger/logger";
import { ensureUserProfile } from "../data/userProfileRepository";
import { upsertDeviceToken } from "../data/deviceTokenRepository";
import {
  deleteWatchlistItem,
  listWatchlistItems,
  upsertWatchlistItem,
} from "../data/watchlistRepository";
import { listQuoteCacheBySymbols } from "../../quotes/data/quoteCacheRepository";
import {
  getUserAlertSettings,
  updateUserAlertSettings,
} from "../data/userAlertSettingsRepository";

interface UpsertWatchlistRequest {
  stockSymbol: string;
  stockName: string;
  market?: string;
  averagePurchasePrice?: number | null;
  notificationsEnabled?: boolean;
}

interface UpdateAlertSettingsRequest {
  riseThresholdPercent?: number;
  dropThresholdPercent?: number;
  notificationsEnabled?: boolean;
}

interface RegisterDeviceTokenRequest {
  token?: string;
  platform?: string;
}

function requireUid(uid: string | undefined): string {
  if (!uid) {
    throw new HttpsError("unauthenticated", "Authentication is required.");
  }

  return uid;
}

export const ensureCurrentUserProfile = onCall({ region: APP_REGION }, async (request) => {
  try {
    return await ensureUserProfile(request);
  } catch (error) {
    logger.error("ensureCurrentUserProfile failed", {
      error: error instanceof Error ? error.message : "unknown",
    });
    throw new HttpsError("internal", "Failed to ensure user profile.");
  }
});

export const listCurrentUserWatchlist = onCall({ region: APP_REGION }, async (request) => {
  const uid = requireUid(request.auth?.uid);
  return listWatchlistItems(uid);
});

export const listCurrentUserWatchlistWithQuotes = onCall(
  { region: APP_REGION },
  async (request) => {
    try {
      const uid = requireUid(request.auth?.uid);
      const items = await listWatchlistItems(uid);
      const quoteCache = await listQuoteCacheBySymbols(
        items.map((item) => item.stockSymbol),
      );

      return items.map((item) => {
        const cachedQuote = quoteCache.get(item.stockSymbol);
        if (!cachedQuote) {
          return item;
        }

        return {
          ...item,
          currentPrice: cachedQuote.currentPrice,
          currentPriceAsOf: cachedQuote.currentPriceAsOf,
          currentDayHighPrice: cachedQuote.currentDayHighPrice,
          currentDayLowPrice: cachedQuote.currentDayLowPrice,
          per: cachedQuote.per,
          pbr: cachedQuote.pbr,
          marketCap: cachedQuote.marketCap,
          volume: cachedQuote.volume,
        };
      });
    } catch (error) {
      logger.error("listCurrentUserWatchlistWithQuotes failed", {
        error: error instanceof Error ? error.message : "unknown",
      });
      throw error;
    }
  },
);

export const upsertCurrentUserWatchlistItem = onCall(
  { region: APP_REGION },
  async (request: { auth?: { uid?: string }; data: UpsertWatchlistRequest }) => {
    try {
      const uid = requireUid(request.auth?.uid);
      const { stockSymbol, stockName } = request.data;

      if (!stockSymbol?.trim() || !stockName?.trim()) {
        throw new HttpsError("invalid-argument", "stockSymbol and stockName are required.");
      }

      return upsertWatchlistItem(uid, {
        stockSymbol: stockSymbol.trim(),
        stockName: stockName.trim(),
        market: request.data.market?.trim(),
        averagePurchasePrice: request.data.averagePurchasePrice ?? null,
        notificationsEnabled: request.data.notificationsEnabled,
      });
    } catch (error) {
      logger.error("upsertCurrentUserWatchlistItem failed", {
        error: error instanceof Error ? error.message : "unknown",
      });
      throw error;
    }
  },
);

export const deleteCurrentUserWatchlistItem = onCall(
  { region: APP_REGION },
  async (request: { auth?: { uid?: string }; data: { stockSymbol?: string } }) => {
    const uid = requireUid(request.auth?.uid);
    const stockSymbol = request.data.stockSymbol?.trim();

    if (!stockSymbol) {
      throw new HttpsError("invalid-argument", "stockSymbol is required.");
    }

    await deleteWatchlistItem(uid, stockSymbol);
    return { success: true };
  },
);

export const getCurrentUserAlertSettings = onCall({ region: APP_REGION }, async (request) => {
  const uid = requireUid(request.auth?.uid);
  return getUserAlertSettings(uid);
});

export const registerCurrentDeviceToken = onCall(
  { region: APP_REGION },
  async (request: { auth?: { uid?: string }; data: RegisterDeviceTokenRequest }) => {
    const uid = requireUid(request.auth?.uid);
    const token = request.data.token?.trim();
    const platform = request.data.platform?.trim();

    if (!token || !platform) {
      throw new HttpsError("invalid-argument", "token and platform are required.");
    }

    return upsertDeviceToken(uid, {
      token,
      platform,
    });
  },
);

export const updateCurrentUserAlertSettings = onCall(
  { region: APP_REGION },
  async (request: { auth?: { uid?: string }; data: UpdateAlertSettingsRequest }) => {
    const uid = requireUid(request.auth?.uid);
    const input = request.data;

    if (
      input.riseThresholdPercent !== undefined &&
      input.riseThresholdPercent < 0
    ) {
      throw new HttpsError("invalid-argument", "riseThresholdPercent must be >= 0.");
    }

    if (
      input.dropThresholdPercent !== undefined &&
      input.dropThresholdPercent < 0
    ) {
      throw new HttpsError("invalid-argument", "dropThresholdPercent must be >= 0.");
    }

    return updateUserAlertSettings(uid, input);
  },
);
