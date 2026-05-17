# Firebase Workspace

## Quick Start
1. Update [.firebaserc](/Users/imsehwan/StudioProjects/StockHelper/firebase/.firebaserc) with the real Firebase project id.
2. Copy [functions/.secret.local.example](/Users/imsehwan/StudioProjects/StockHelper/firebase/functions/.secret.local.example) to `functions/.secret.local`.
3. Fill the local secret file with values from [Secret.md](/Users/imsehwan/StudioProjects/StockHelper/Secret.md).
4. Install dependencies in [functions](/Users/imsehwan/StudioProjects/StockHelper/firebase/functions).
5. Start the local emulators from [firebase](/Users/imsehwan/StudioProjects/StockHelper/firebase).

## Useful Commands
```bash
cd firebase/functions
npm install
npm run lint

cd ../
firebase emulators:start
```

## Current Exports
- `getStockNews`: HTTP function for stock news lookup with shared cache.
- `getStockNewsCallable`: callable variant of the stock news lookup.
- `getStockAnalysisSnapshot`: callable function for KIS-derived analysis snapshots.
- `getStockDailyCandles`: callable function for daily candle data.
- `getCurrentStockRecommendations`: callable function for the latest stored Top 10 recommendations.
- `searchStocks`: callable function for stock search.
- `runStockRecommendationSweep`: scheduled function entry point for the daily recommendation sweep.
- `runPriceAlertSweep`: scheduled function entry point for price tracking and alerts.
- `ensureCurrentUserProfile`, `listCurrentUserWatchlist`, `listCurrentUserWatchlistWithQuotes`, `upsertCurrentUserWatchlistItem`, `deleteCurrentUserWatchlistItem`, `getCurrentUserAlertSettings`, `updateCurrentUserAlertSettings`, `registerCurrentDeviceToken`: user watchlist and alert management callables.
- The price alert sweep and recommendation sweep logic are split into job files and pure logic helpers for testing.
