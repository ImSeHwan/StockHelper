import type { DailyCandle } from "../../analysis/domain/dailyCandle";
import type { StockRecommendationItem } from "../domain/stockRecommendation";

interface BuildRecommendationInput {
  stockSymbol: string;
  stockName: string;
  market: string;
  candles: DailyCandle[];
  currentPrice: number | null;
  marketCap: number | null;
  updatedAt: string;
}

interface BollingerBands {
  upperBand: number;
  middleBand: number;
  lowerBand: number;
}

interface MacdSeries {
  macd: Array<number | null>;
  signal: Array<number | null>;
}

const MINIMUM_CANDLES = 60;

export function buildTechnicalRecommendation(
  input: BuildRecommendationInput,
): Omit<StockRecommendationItem, "rank"> | null {
  const normalized = normalizeCandles(input.candles);
  if (normalized.length < MINIMUM_CANDLES) {
    return null;
  }

  const closes = normalized.map((candle) => candle.close);
  const volumes = normalized.map((candle) => candle.volume);
  const latest = normalized.at(-1);
  const previous = normalized.at(-2);

  if (!latest || !previous) {
    return null;
  }

  const ma5 = calculateMovingAverage(closes, 5);
  const ma20 = calculateMovingAverage(closes, 20);
  const ma60 = calculateMovingAverage(closes, 60);
  const rsiSeries = calculateRsiSeries(closes, 14);
  const macdSeries = calculateMacdSeries(closes);
  const bands = calculateBollingerBands(closes, 20, 2);
  const averageVolume20 = calculateAverageVolume(volumes, 20);

  const latestRsi = rsiSeries.at(-1);
  const previousRsi = rsiSeries.at(-2);
  const latestMacd = macdSeries.macd.at(-1);
  const previousMacd = macdSeries.macd.at(-2);
  const latestSignalLine = macdSeries.signal.at(-1);
  const previousSignalLine = macdSeries.signal.at(-2);

  if (
    ma5 === null ||
    ma20 === null ||
    ma60 === null ||
    latestRsi == null ||
    previousRsi == null ||
    latestMacd == null ||
    previousMacd == null ||
    latestSignalLine == null ||
    previousSignalLine == null ||
    bands === null ||
    averageVolume20 === null
  ) {
    return null;
  }

  const resolvedLatestRsi = latestRsi;
  const resolvedPreviousRsi = previousRsi;
  const resolvedLatestMacd = latestMacd;
  const resolvedPreviousMacd = previousMacd;
  const resolvedLatestSignalLine = latestSignalLine;
  const resolvedPreviousSignalLine = previousSignalLine;
  const resolvedBands = bands;

  let buyScore = 0;
  let sellScore = 0;
  const buyReasons: string[] = [];
  const sellReasons: string[] = [];

  if (ma20 > ma60) {
    buyScore += 2;
    buyReasons.push("중기 추세가 장기 추세 위에 있습니다.");
  } else if (ma20 < ma60) {
    sellScore += 2;
    sellReasons.push("중기 추세가 장기 추세 아래에 있습니다.");
  }

  if (resolvedLatestRsi > 30 && resolvedPreviousRsi <= 30) {
    buyScore += 1;
    buyReasons.push("RSI가 과매도 구간에서 회복되었습니다.");
  } else if (resolvedLatestRsi < 70 && resolvedPreviousRsi >= 70) {
    sellScore += 1;
    sellReasons.push("RSI가 과열 구간 아래로 내려왔습니다.");
  }

  if (
    resolvedLatestMacd > resolvedLatestSignalLine &&
    resolvedPreviousMacd <= resolvedPreviousSignalLine
  ) {
    buyScore += 2;
    buyReasons.push("MACD가 시그널선을 상향 돌파했습니다.");
  } else if (
    resolvedLatestMacd < resolvedLatestSignalLine &&
    resolvedPreviousMacd >= resolvedPreviousSignalLine
  ) {
    sellScore += 2;
    sellReasons.push("MACD가 시그널선을 하향 이탈했습니다.");
  }

  const previousBands = calculateBollingerBands(closes.slice(0, -1), 20, 2);
  const previousMa20 = calculateMovingAverage(closes.slice(0, -1), 20);

  if (
    previousBands !== null &&
    previous.close <= previousBands.lowerBand * 1.01 &&
    latest.close > previous.close &&
    latest.close >= latest.open
  ) {
    buyScore += 1;
    buyReasons.push("볼린저 하단 부근에서 반등 흐름이 나왔습니다.");
  } else if (
    previousMa20 !== null &&
    previous.close <= previousMa20 &&
    latest.close > ma20 &&
    latest.close >= latest.open
  ) {
    buyScore += 1;
    buyReasons.push("종가가 MA20 위로 회복되었습니다.");
  }

  if (
    previousBands !== null &&
    previous.close >= previousBands.upperBand * 0.99 &&
    latest.close < previous.close &&
    latest.close <= latest.open
  ) {
    sellScore += 1;
    sellReasons.push("볼린저 상단 부근에서 되밀림이 나타났습니다.");
  }

  const volumeRatio = averageVolume20 <= 0 ? 0 : latest.volume / averageVolume20;
  if (volumeRatio >= 1.5 && latest.close > latest.open) {
    buyScore += 1;
    buyReasons.push("거래량 증가와 함께 양봉으로 마감했습니다.");
  } else if (volumeRatio >= 1.5 && latest.close < latest.open) {
    sellScore += 1;
    sellReasons.push("거래량 증가와 함께 음봉으로 마감했습니다.");
  }

  const signal = resolveSignal({ buyScore, sellScore });
  const signalLabel = signal === "BUY" ? "매수 우위" : signal === "SELL" ? "매도 경계" : "관망";
  const reasons = signal === "SELL" ? sellReasons : buyReasons;
  const summaryReason =
    reasons.length > 0
      ? reasons.slice(0, 2).join(" ")
      : signal === "HOLD"
        ? buildHoldReason({ buyReasons, sellReasons })
        : "뚜렷한 신호가 부족합니다.";

  return {
    stockSymbol: input.stockSymbol,
    stockName: input.stockName,
    market: input.market,
    score: scoreFromSignals(buyScore, sellScore),
    signal,
    signalLabel,
    summaryReason,
    reasons: reasons.length > 0 ? reasons : [buildHoldReason({ buyReasons, sellReasons })],
    buyScore,
    sellScore,
    currentPrice: input.currentPrice,
    marketCap: input.marketCap,
    metrics: {
      ma5,
      ma20,
      ma60,
      rsi: resolvedLatestRsi,
      macd: resolvedLatestMacd,
      signalLine: resolvedLatestSignalLine,
      upperBand: resolvedBands.upperBand,
      middleBand: resolvedBands.middleBand,
      lowerBand: resolvedBands.lowerBand,
      volumeRatio,
      latestClose: latest.close,
      latestDate: latest.date,
      marketCap: input.marketCap,
    },
    updatedAt: input.updatedAt,
  };
}

function normalizeCandles(candles: DailyCandle[]): DailyCandle[] {
  return [...candles].sort((left, right) => left.date.localeCompare(right.date));
}

function calculateMovingAverage(values: number[], period: number): number | null {
  if (period <= 0 || values.length < period) {
    return null;
  }

  const window = values.slice(-period);
  return window.reduce((sum, value) => sum + value, 0) / period;
}

function calculateAverageVolume(volumes: number[], period: number): number | null {
  return calculateMovingAverage(volumes, period);
}

function calculateEmaSeries(values: number[], period: number): Array<number | null> {
  if (period <= 0 || values.length === 0) {
    return [];
  }

  const results = Array<number | null>(values.length).fill(null);
  if (values.length < period) {
    return results;
  }

  const initialAverage =
    values.slice(0, period).reduce((sum, value) => sum + value, 0) / period;
  results[period - 1] = initialAverage;
  const multiplier = 2 / (period + 1);

  for (let index = period; index < values.length; index += 1) {
    const previous = results[index - 1];
    if (previous === null) {
      continue;
    }

    const currentValue = values[index];
    if (currentValue === undefined) {
      continue;
    }

    results[index] = ((currentValue - previous) * multiplier) + previous;
  }

  return results;
}

function calculateRsiSeries(closes: number[], period: number): Array<number | null> {
  const results = Array<number | null>(closes.length).fill(null);
  if (closes.length <= period) {
    return results;
  }

  let gainSum = 0;
  let lossSum = 0;
  for (let index = 1; index <= period; index += 1) {
    const change = closes[index] - closes[index - 1];
    if (change >= 0) {
      gainSum += change;
    } else {
      lossSum += Math.abs(change);
    }
  }

  let averageGain = gainSum / period;
  let averageLoss = lossSum / period;
  results[period] = rsiFromAverages(averageGain, averageLoss);

  for (let index = period + 1; index < closes.length; index += 1) {
    const change = closes[index] - closes[index - 1];
    const gain = change > 0 ? change : 0;
    const loss = change < 0 ? Math.abs(change) : 0;
    averageGain = ((averageGain * (period - 1)) + gain) / period;
    averageLoss = ((averageLoss * (period - 1)) + loss) / period;
    results[index] = rsiFromAverages(averageGain, averageLoss);
  }

  return results;
}

function rsiFromAverages(averageGain: number, averageLoss: number): number {
  if (averageLoss <= 0) {
    return 100;
  }

  const relativeStrength = averageGain / averageLoss;
  return 100 - (100 / (1 + relativeStrength));
}

function calculateMacdSeries(closes: number[]): MacdSeries {
  const ema12 = calculateEmaSeries(closes, 12);
  const ema26 = calculateEmaSeries(closes, 26);
  const macd = Array<number | null>(closes.length).fill(null);

  for (let index = 0; index < closes.length; index += 1) {
    const fast = ema12[index];
    const slow = ema26[index];
    if (fast !== null && slow !== null) {
      macd[index] = fast - slow;
    }
  }

  const compactMacd = macd.filter((value): value is number => value !== null);
  const compactSignal = calculateEmaSeries(compactMacd, 9);
  const signal = Array<number | null>(closes.length).fill(null);
  let compactIndex = 0;

  for (let index = 0; index < macd.length; index += 1) {
    if (macd[index] === null) {
      continue;
    }

    signal[index] = compactSignal[compactIndex];
    compactIndex += 1;
  }

  return { macd, signal };
}

function calculateBollingerBands(
  closes: number[],
  period: number,
  standardDeviationMultiplier: number,
): BollingerBands | null {
  const middleBand = calculateMovingAverage(closes, period);
  if (middleBand === null) {
    return null;
  }

  const window = closes.slice(-period);
  const variance =
    window.reduce((sum, value) => sum + ((value - middleBand) ** 2), 0) / period;
  const standardDeviation = Math.sqrt(variance);

  return {
    upperBand: middleBand + (standardDeviation * standardDeviationMultiplier),
    middleBand,
    lowerBand: middleBand - (standardDeviation * standardDeviationMultiplier),
  };
}

function resolveSignal(input: { buyScore: number; sellScore: number }): "BUY" | "HOLD" | "SELL" {
  if (input.buyScore >= input.sellScore + 2 && input.buyScore >= 3) {
    return "BUY";
  }

  if (input.sellScore >= input.buyScore + 2 && input.sellScore >= 3) {
    return "SELL";
  }

  return "HOLD";
}

function scoreFromSignals(buyScore: number, sellScore: number): number {
  return Number(((buyScore * 1.2) - (sellScore * 0.8)).toFixed(2));
}

function buildHoldReason(input: {
  buyReasons: string[];
  sellReasons: string[];
}): string {
  if (input.buyReasons.length > 0 && input.sellReasons.length > 0) {
    return "매수와 매도 신호가 혼재해 추가 확인이 필요합니다.";
  }

  if (input.buyReasons.length > 0) {
    return "긍정 신호가 있지만 확정적인 추세 전환으로 보긴 이릅니다.";
  }

  if (input.sellReasons.length > 0) {
    return "경계 신호가 있으나 단기 변동일 수 있어 관찰이 필요합니다.";
  }

  return "뚜렷한 추세 신호가 부족합니다.";
}
