export interface QuotePriceResult {
  stockSymbol: string;
  currentPrice: number;
  asOf: string;
}

export async function fetchDomesticQuotePrice(_input: {
  appKey: string;
  appSecret: string;
  stockSymbol: string;
}): Promise<QuotePriceResult> {
  throw new Error("KIS quote client is not implemented yet.");
}

