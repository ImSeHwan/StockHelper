export interface StockAnalysisMetric {
  label: string;
  value: string;
}

export interface StockAnalysisRow {
  date: string | null;
  metrics: StockAnalysisMetric[];
  raw: Record<string, unknown>;
}

export interface StockAnalysisSection {
  title: string;
  trId: string;
  path: string;
  fetchedAt: string;
  summary: string;
  latestDate: string | null;
  rows: StockAnalysisRow[];
}

export interface StockAnalysisSnapshot {
  stockSymbol: string;
  stockName: string;
  market: string;
  fetchedAt: string;
  updatedAt: string;
  supplyTrend: {
    investorTradeByStockDaily: StockAnalysisSection | null;
    foreignBrokerPurchaseTrend: StockAnalysisSection | null;
  };
  programTrade: {
    programTradeByStock: StockAnalysisSection | null;
    programTradeByStockDaily: StockAnalysisSection | null;
  };
}
