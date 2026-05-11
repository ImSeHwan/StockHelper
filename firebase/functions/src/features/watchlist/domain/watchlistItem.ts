export interface WatchlistItem {
  stockSymbol: string;
  stockName: string;
  market: string;
  addedAt: string;
  averagePurchasePrice: number | null;
  currentPrice: number | null;
  currentPriceAsOf: string | null;
  lowestPriceSinceAdded: number | null;
  highestPriceSinceOwned: number | null;
  lastRiseAlertTriggeredAt: string | null;
  lastDropAlertTriggeredAt: string | null;
  notificationsEnabled: boolean;
}

export interface UpsertWatchlistItemInput {
  stockSymbol: string;
  stockName: string;
  market?: string;
  averagePurchasePrice?: number | null;
  notificationsEnabled?: boolean;
}
