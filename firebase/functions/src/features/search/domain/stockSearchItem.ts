export interface StockSearchItem {
  symbol: string;
  name: string;
  market: string;
}

export interface SearchStocksResult {
  query: string;
  items: StockSearchItem[];
  cacheHit: boolean;
}
