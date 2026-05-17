import { KIS_APP_KEY, KIS_APP_SECRET } from "../../../config/env";
import { logger } from "../../../core/logger/logger";
import { fetchDomesticKisJson } from "../../../clients/kis/kisClient";
import type {
  StockAnalysisSection,
  StockAnalysisSnapshot,
} from "../domain/stockAnalysisSnapshot";
import { getStockAnalysisSnapshot, saveStockAnalysisSnapshot } from "../data/stockAnalysisSnapshotRepository";
import {
  buildStockAnalysisSection,
  buildTrendQuery,
  KIS_ANALYSIS_ENDPOINTS,
  toKstDateString,
  type KisEndpointDefinition,
  type KisTrendResponse,
} from "./stockAnalysisSnapshotParser";

export async function buildAndSaveStockAnalysisSnapshot(input: {
  stockSymbol: string;
  stockName: string;
  market?: string;
}): Promise<StockAnalysisSnapshot> {
  const stockSymbol = input.stockSymbol.trim();
  const stockName = input.stockName.trim();
  const market = input.market?.trim() || "domestic";
  if (!stockSymbol || !stockName) {
    throw new Error("stockSymbol and stockName are required.");
  }

  const fetchedAt = new Date().toISOString();
  const [investorTradeByStockDaily, foreignBrokerPurchaseTrend, programTradeByStock, programTradeByStockDaily] =
    await Promise.all([
      fetchStockTrendSection(KIS_ANALYSIS_ENDPOINTS.investorTradeByStockDaily, stockSymbol),
      fetchStockTrendSection(KIS_ANALYSIS_ENDPOINTS.foreignBrokerPurchaseTrend, stockSymbol),
      fetchStockTrendSection(KIS_ANALYSIS_ENDPOINTS.programTradeByStock, stockSymbol),
      fetchStockTrendSection(KIS_ANALYSIS_ENDPOINTS.programTradeByStockDaily, stockSymbol),
    ]);

  const snapshot: StockAnalysisSnapshot = {
    stockSymbol,
    stockName,
    market,
    fetchedAt,
    updatedAt: fetchedAt,
    supplyTrend: {
      investorTradeByStockDaily,
      foreignBrokerPurchaseTrend,
    },
    programTrade: {
      programTradeByStock,
      programTradeByStockDaily,
    },
  };

  await saveStockAnalysisSnapshot(snapshot);
  logger.info("Saved stock analysis snapshot", {
    stockSymbol,
    market,
  });
  return snapshot;
}

export async function getOrBuildStockAnalysisSnapshot(input: {
  stockSymbol: string;
  stockName: string;
  market?: string;
}): Promise<StockAnalysisSnapshot> {
  const stockSymbol = input.stockSymbol.trim();
  const market = input.market?.trim() || "domestic";
  const cached = await getStockAnalysisSnapshot(market, stockSymbol);
  if (cached) {
    return cached;
  }

  return buildAndSaveStockAnalysisSnapshot(input);
}

async function fetchStockTrendSection(
  endpoint: KisEndpointDefinition,
  stockSymbol: string,
): Promise<StockAnalysisSection | null> {
  try {
    const today = toKstDateString(new Date());
    const response = await fetchDomesticKisJson<KisTrendResponse>({
      appKey: KIS_APP_KEY.value(),
      appSecret: KIS_APP_SECRET.value(),
      path: endpoint.path,
      trId: endpoint.trId,
      query: buildTrendQuery(endpoint, stockSymbol, today),
    });

    return buildStockAnalysisSection({
      endpoint,
      response,
      fetchedAt: new Date(),
    });
  } catch (error) {
    logger.warn("Failed to fetch stock analysis section", {
      stockSymbol,
      title: endpoint.title,
      error: error instanceof Error ? error.message : "unknown",
    });
    return null;
  }
}
