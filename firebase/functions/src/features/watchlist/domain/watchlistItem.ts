export interface WatchlistItem {
  stockSymbol: string;
  stockName: string;
  market: string;
  addedAt: string;
  averagePurchasePrice: number | null;
  currentPrice: number | null;
  currentPriceAsOf: string | null;
  currentDayHighPrice: number | null;
  currentDayLowPrice: number | null;
  per: number | null;
  pbr: number | null;
  marketCap: number | null;
  volume: number | null;
  lowestPriceSinceAdded: number | null;
  highestPriceSinceOwned: number | null;
  lastRiseAlertTriggeredAt: string | null;
  lastRiseAlertReferencePrice: number | null;
  lastDropAlertTriggeredAt: string | null;
  lastDropAlertReferencePrice: number | null;
  notificationsEnabled: boolean;
}

export interface UpsertWatchlistItemInput {
  stockSymbol: string;
  stockName: string;
  market?: string;
  averagePurchasePrice?: number | null;
  notificationsEnabled?: boolean;
}
