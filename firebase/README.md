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
- `runPriceAlertSweep`: scheduled function skeleton for price tracking and alerts.
