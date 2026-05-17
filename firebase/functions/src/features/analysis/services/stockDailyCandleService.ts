import { fetchDomesticKisJson } from "../../../clients/kis/kisClient";
import { KIS_APP_KEY, KIS_APP_SECRET } from "../../../config/env";
import type { DailyCandle } from "../domain/dailyCandle";

interface KisDailyItemChartPriceResponse {
  output2?: unknown;
}

export async function fetchStockDailyCandles(
  stockSymbol: string,
  options?: {
    lookbackDays?: number;
    maxCandles?: number;
  },
): Promise<DailyCandle[]> {
  const endDate = formatCompactDate(new Date());
  const lookbackDays = options?.lookbackDays ?? 420;
  const startDate = formatCompactDate(daysAgo(lookbackDays));
  const response = await fetchDomesticKisJson<KisDailyItemChartPriceResponse>({
    appKey: KIS_APP_KEY.value(),
    appSecret: KIS_APP_SECRET.value(),
    path: "/uapi/domestic-stock/v1/quotations/inquire-daily-itemchartprice",
    trId: "FHKST03010100",
    query: {
      FID_COND_MRKT_DIV_CODE: "J",
      FID_INPUT_ISCD: stockSymbol,
      FID_INPUT_DATE_1: startDate,
      FID_INPUT_DATE_2: endDate,
      FID_PERIOD_DIV_CODE: "D",
      FID_ORG_ADJ_PRC: "1",
    },
  });

  const normalized = normalizeCandles(response.output2);
  const maxCandles = options?.maxCandles ?? 120;
  return normalized.slice(-maxCandles);
}

function normalizeCandles(value: unknown): DailyCandle[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((item) => normalizeCandle(item))
    .filter((item): item is DailyCandle => item !== null)
    .sort((left, right) => left.date.localeCompare(right.date));
}

function normalizeCandle(value: unknown): DailyCandle | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const raw = value as Record<string, unknown>;
  const date = raw.stck_bsop_date?.toString().trim() ?? "";
  const open = parseFiniteNumber(raw.stck_oprc);
  const high = parseFiniteNumber(raw.stck_hgpr);
  const low = parseFiniteNumber(raw.stck_lwpr);
  const close = parseFiniteNumber(raw.stck_clpr);
  const volume = parseFiniteNumber(raw.acml_vol);

  if (
    date.length !== 8 ||
    open === null ||
    high === null ||
    low === null ||
    close === null ||
    volume === null
  ) {
    return null;
  }

  return {
    date,
    open,
    high,
    low,
    close,
    volume,
  };
}

function parseFiniteNumber(value: unknown): number | null {
  const parsed =
    typeof value === "number"
      ? value
      : typeof value === "string"
        ? Number(value.trim())
        : Number.NaN;

  if (!Number.isFinite(parsed)) {
    return null;
  }

  return parsed;
}

function formatCompactDate(date: Date): string {
  const year = date.getFullYear().toString().padStart(4, "0");
  const month = (date.getMonth() + 1).toString().padStart(2, "0");
  const day = date.getDate().toString().padStart(2, "0");
  return `${year}${month}${day}`;
}

function daysAgo(days: number): Date {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date;
}
