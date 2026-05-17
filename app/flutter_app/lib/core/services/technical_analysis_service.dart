import 'dart:math' as math;

import '../models/candle.dart';
import '../models/technical_signal.dart';

class TechnicalAnalysisService {
  const TechnicalAnalysisService();

  static const int minimumCandles = 60;

  TechnicalSignal? calculateSignal(List<Candle> candles) {
    final normalized = _normalizeCandles(candles);
    if (normalized.length < minimumCandles) {
      return null;
    }

    final closes = normalized
        .map((candle) => candle.close)
        .toList(growable: false);
    final volumes = normalized
        .map((candle) => candle.volume)
        .toList(growable: false);
    final latest = normalized.last;
    final previous = normalized[normalized.length - 2];

    final ma5 = calculateMovingAverage(closes, 5);
    final ma20 = calculateMovingAverage(closes, 20);
    final ma60 = calculateMovingAverage(closes, 60);
    final rsiSeries = calculateRsiSeries(closes, 14);
    final macdSeries = _calculateMacdSeries(closes);
    final bands = _calculateBollingerBands(closes, 20, 2);
    final averageVolume20 = calculateAverageVolume(volumes, 20);

    final latestRsi = rsiSeries.last;
    final previousRsi = rsiSeries[rsiSeries.length - 2];
    final latestMacd = macdSeries.macd.last;
    final previousMacd = macdSeries.macd[macdSeries.macd.length - 2];
    final latestSignalLine = macdSeries.signal.last;
    final previousSignalLine = macdSeries.signal[macdSeries.signal.length - 2];

    if ([
      ma5,
      ma20,
      ma60,
      latestRsi,
      previousRsi,
      latestMacd,
      previousMacd,
      latestSignalLine,
      previousSignalLine,
      bands,
      averageVolume20,
    ].any((value) => value == null)) {
      return null;
    }

    final resolvedMa5 = ma5!;
    final resolvedMa20 = ma20!;
    final resolvedMa60 = ma60!;
    final resolvedLatestRsi = latestRsi!;
    final resolvedPreviousRsi = previousRsi!;
    final resolvedLatestMacd = latestMacd!;
    final resolvedPreviousMacd = previousMacd!;
    final resolvedLatestSignalLine = latestSignalLine!;
    final resolvedPreviousSignalLine = previousSignalLine!;
    final resolvedBands = bands!;
    final resolvedAverageVolume20 = averageVolume20!;

    var buyScore = 0;
    var sellScore = 0;
    final buyReasons = <String>[];
    final sellReasons = <String>[];

    if (resolvedMa20 > resolvedMa60) {
      buyScore += 2;
      buyReasons.add('중기 추세가 장기 추세 위에 있습니다.');
    } else if (resolvedMa20 < resolvedMa60) {
      sellScore += 2;
      sellReasons.add('중기 추세가 장기 추세 아래에 있습니다.');
    }

    if (resolvedLatestRsi > 30 && resolvedPreviousRsi <= 30) {
      buyScore += 1;
      buyReasons.add('RSI가 과매도 구간에서 회복되었습니다.');
    } else if (resolvedLatestRsi < 70 && resolvedPreviousRsi >= 70) {
      sellScore += 1;
      sellReasons.add('RSI가 과열 구간 아래로 내려왔습니다.');
    }

    if (resolvedLatestMacd > resolvedLatestSignalLine &&
        resolvedPreviousMacd <= resolvedPreviousSignalLine) {
      buyScore += 2;
      buyReasons.add('MACD가 시그널선을 상향 돌파했습니다.');
    } else if (resolvedLatestMacd < resolvedLatestSignalLine &&
        resolvedPreviousMacd >= resolvedPreviousSignalLine) {
      sellScore += 2;
      sellReasons.add('MACD가 시그널선을 하향 이탈했습니다.');
    }

    final previousLowerBand = _calculateBollingerBands(
      closes.sublist(0, closes.length - 1),
      20,
      2,
    );
    final previousUpperBand = previousLowerBand;
    final previousMa20 = calculateMovingAverage(
      closes.sublist(0, closes.length - 1),
      20,
    );

    if (previousLowerBand != null &&
        previous.close <= previousLowerBand.lowerBand * 1.01 &&
        latest.close > previous.close &&
        latest.close >= latest.open) {
      buyScore += 1;
      buyReasons.add('볼린저 하단 부근에서 반등 흐름이 나왔습니다.');
    } else if (previousMa20 != null &&
        previous.close <= previousMa20 &&
        latest.close > resolvedMa20 &&
        latest.close >= latest.open) {
      buyScore += 1;
      buyReasons.add('종가가 MA20 위로 회복되었습니다.');
    }

    if (previousUpperBand != null &&
        previous.close >= previousUpperBand.upperBand * 0.99 &&
        latest.close < previous.close &&
        latest.close <= latest.open) {
      sellScore += 1;
      sellReasons.add('볼린저 상단 부근에서 되밀림이 나타났습니다.');
    }

    final volumeRatio = resolvedAverageVolume20 <= 0
        ? 0.0
        : latest.volume / resolvedAverageVolume20;
    if (volumeRatio >= 1.5 && latest.close > latest.open) {
      buyScore += 1;
      buyReasons.add('거래량 증가와 함께 양봉으로 마감했습니다.');
    } else if (volumeRatio >= 1.5 && latest.close < latest.open) {
      sellScore += 1;
      sellReasons.add('거래량 증가와 함께 음봉으로 마감했습니다.');
    }

    final signal = _resolveSignal(buyScore: buyScore, sellScore: sellScore);
    final presentation = _presentationFor(signal);
    final reason = switch (signal) {
      'BUY' => buyReasons.take(3).join(' '),
      'SELL' => sellReasons.take(3).join(' '),
      _ => _buildHoldReason(buyReasons: buyReasons, sellReasons: sellReasons),
    };

    return TechnicalSignal(
      signal: signal,
      signalLabel: presentation.$1,
      description: presentation.$2,
      buyScore: buyScore,
      sellScore: sellScore,
      rsi: resolvedLatestRsi,
      macd: resolvedLatestMacd,
      signalLine: resolvedLatestSignalLine,
      ma5: resolvedMa5,
      ma20: resolvedMa20,
      ma60: resolvedMa60,
      upperBand: resolvedBands.upperBand,
      middleBand: resolvedBands.middleBand,
      lowerBand: resolvedBands.lowerBand,
      volumeRatio: volumeRatio,
      latestClose: latest.close,
      latestDate: latest.date,
      reason: reason,
    );
  }

  /// Calculates the simple moving average using the most recent [period] closes.
  double? calculateMovingAverage(List<double> values, int period) {
    if (values.length < period || period <= 0) {
      return null;
    }

    final window = values.sublist(values.length - period);
    return window.reduce((left, right) => left + right) / period;
  }

  /// Calculates the EMA series and returns aligned nullable values.
  List<double?> calculateEmaSeries(List<double> values, int period) {
    if (period <= 0 || values.isEmpty) {
      return const [];
    }

    final results = List<double?>.filled(values.length, null);
    if (values.length < period) {
      return results;
    }

    final initialAverage =
        values.take(period).reduce((left, right) => left + right) / period;
    results[period - 1] = initialAverage;
    final multiplier = 2 / (period + 1);

    for (var index = period; index < values.length; index += 1) {
      final previous = results[index - 1]!;
      results[index] = ((values[index] - previous) * multiplier) + previous;
    }

    return results;
  }

  /// Calculates the RSI series with Wilder smoothing for the given [period].
  List<double?> calculateRsiSeries(List<double> closes, int period) {
    final results = List<double?>.filled(closes.length, null);
    if (closes.length <= period) {
      return results;
    }

    var gainSum = 0.0;
    var lossSum = 0.0;
    for (var index = 1; index <= period; index += 1) {
      final change = closes[index] - closes[index - 1];
      if (change >= 0) {
        gainSum += change;
      } else {
        lossSum += change.abs();
      }
    }

    var averageGain = gainSum / period;
    var averageLoss = lossSum / period;
    results[period] = _rsiFromAverages(averageGain, averageLoss);

    for (var index = period + 1; index < closes.length; index += 1) {
      final change = closes[index] - closes[index - 1];
      final gain = change > 0 ? change : 0.0;
      final loss = change < 0 ? change.abs() : 0.0;
      averageGain = ((averageGain * (period - 1)) + gain) / period;
      averageLoss = ((averageLoss * (period - 1)) + loss) / period;
      results[index] = _rsiFromAverages(averageGain, averageLoss);
    }

    return results;
  }

  /// Calculates the MACD and signal line series using 12/26/9 EMA defaults.
  _MacdSeries _calculateMacdSeries(List<double> closes) {
    final ema12 = calculateEmaSeries(closes, 12);
    final ema26 = calculateEmaSeries(closes, 26);
    final macd = List<double?>.filled(closes.length, null);

    for (var index = 0; index < closes.length; index += 1) {
      final fast = ema12[index];
      final slow = ema26[index];
      if (fast != null && slow != null) {
        macd[index] = fast - slow;
      }
    }

    final compactMacd = macd.whereType<double>().toList(growable: false);
    final compactSignal = calculateEmaSeries(compactMacd, 9);
    final signal = List<double?>.filled(closes.length, null);
    var compactIndex = 0;

    for (var index = 0; index < macd.length; index += 1) {
      if (macd[index] == null) {
        continue;
      }

      signal[index] = compactSignal[compactIndex];
      compactIndex += 1;
    }

    return _MacdSeries(macd: macd, signal: signal);
  }

  /// Calculates Bollinger Bands from the most recent [period] closes.
  _BollingerBands? _calculateBollingerBands(
    List<double> closes,
    int period,
    double standardDeviationMultiplier,
  ) {
    if (closes.length < period || period <= 0) {
      return null;
    }

    final window = closes.sublist(closes.length - period);
    final middleBand = window.reduce((left, right) => left + right) / period;
    var varianceSum = 0.0;
    for (final close in window) {
      final difference = close - middleBand;
      varianceSum += difference * difference;
    }

    final standardDeviation = math.sqrt(varianceSum / period);
    return _BollingerBands(
      upperBand: middleBand + (standardDeviationMultiplier * standardDeviation),
      middleBand: middleBand,
      lowerBand: middleBand - (standardDeviationMultiplier * standardDeviation),
    );
  }

  /// Calculates the average volume using the most recent [period] candles.
  double? calculateAverageVolume(List<double> volumes, int period) {
    if (volumes.length < period || period <= 0) {
      return null;
    }

    final window = volumes.sublist(volumes.length - period);
    return window.reduce((left, right) => left + right) / period;
  }

  String determineSignal({required int buyScore, required int sellScore}) {
    return _resolveSignal(buyScore: buyScore, sellScore: sellScore);
  }

  List<Candle> _normalizeCandles(List<Candle> candles) {
    final uniqueByDate = <int, Candle>{};
    for (final candle in candles) {
      uniqueByDate[candle.date.millisecondsSinceEpoch] = candle;
    }

    final normalized = uniqueByDate.values.toList()
      ..sort((left, right) => left.date.compareTo(right.date));
    return normalized;
  }

  String _resolveSignal({required int buyScore, required int sellScore}) {
    if (buyScore >= 3 && buyScore >= sellScore + 2) {
      return 'BUY';
    }

    if (sellScore >= 3 && sellScore >= buyScore + 2) {
      return 'SELL';
    }

    return 'HOLD';
  }

  (String, String) _presentationFor(String signal) {
    return switch (signal) {
      'BUY' => ('BUY', '이동평균과 모멘텀이 개선되는 흐름입니다.'),
      'SELL' => ('SELL', '이동평균과 모멘텀이 약해지는 흐름입니다.'),
      _ => ('HOLD', '뚜렷한 방향성이 없어 관망이 적절합니다.'),
    };
  }

  String _buildHoldReason({
    required List<String> buyReasons,
    required List<String> sellReasons,
  }) {
    if (buyReasons.isEmpty && sellReasons.isEmpty) {
      return '신호 우위가 뚜렷하지 않아 추가 확인이 필요합니다.';
    }

    final merged = [...buyReasons.take(1), ...sellReasons.take(1)];
    return '${merged.join(' ')} 신호 우위가 충분히 벌어지지 않았습니다.';
  }

  double _rsiFromAverages(double averageGain, double averageLoss) {
    if (averageLoss == 0) {
      return 100;
    }

    final rs = averageGain / averageLoss;
    return 100 - (100 / (1 + rs));
  }
}

class _MacdSeries {
  const _MacdSeries({required this.macd, required this.signal});

  final List<double?> macd;
  final List<double?> signal;
}

class _BollingerBands {
  const _BollingerBands({
    required this.upperBand,
    required this.middleBand,
    required this.lowerBand,
  });

  final double upperBand;
  final double middleBand;
  final double lowerBand;
}
