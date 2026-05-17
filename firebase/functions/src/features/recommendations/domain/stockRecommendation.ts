export interface RecommendationMetricValues {
  ma5: number | null;
  ma20: number | null;
  ma60: number | null;
  rsi: number | null;
  macd: number | null;
  signalLine: number | null;
  upperBand: number | null;
  middleBand: number | null;
  lowerBand: number | null;
  volumeRatio: number | null;
  latestClose: number | null;
  latestDate: string | null;
  marketCap: number | null;
}

export interface StockRecommendationItem {
  stockSymbol: string;
  stockName: string;
  market: string;
  rank: number;
  score: number;
  signal: "BUY" | "HOLD" | "SELL";
  signalLabel: string;
  summaryReason: string;
  reasons: string[];
  buyScore: number;
  sellScore: number;
  currentPrice: number | null;
  marketCap: number | null;
  metrics: RecommendationMetricValues;
  updatedAt: string;
}

export interface CurrentRecommendationsSnapshot {
  market: string;
  universeLabel: string;
  universeCount: number;
  topItemCount: number;
  generatedAt: string;
  updatedAt: string;
  items: StockRecommendationItem[];
}
