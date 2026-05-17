import 'package:flutter_test/flutter_test.dart';
import 'package:flutter_app/core/models/candle.dart';
import 'package:flutter_app/core/services/technical_analysis_service.dart';

void main() {
  const service = TechnicalAnalysisService();

  test('returns null when candle count is below minimum', () {
    final candles = List.generate(
      59,
      (index) => Candle(
        date: DateTime(2024, 1, index + 1),
        open: 100,
        high: 101,
        low: 99,
        close: 100,
        volume: 1000,
      ),
    );

    expect(service.calculateSignal(candles), isNull);
  });

  test('calculates moving average and volume average safely', () {
    final closes = [10.0, 20.0, 30.0, 40.0, 50.0];
    final volumes = [100.0, 200.0, 300.0, 400.0, 500.0];

    expect(service.calculateMovingAverage(closes, 5), 30);
    expect(service.calculateAverageVolume(volumes, 5), 300);
  });

  test('returns a populated signal for realistic candle history', () {
    final candles = _buildBuySetupCandles();

    final signal = service.calculateSignal(candles);

    expect(signal, isNotNull);
    expect(signal!.signal, isNotEmpty);
    expect(signal.ma20, greaterThan(0));
    expect(signal.rsi, inInclusiveRange(0, 100));
  });

  test('determines buy, sell, and hold with weighted thresholds', () {
    expect(service.determineSignal(buyScore: 4, sellScore: 1), 'BUY');
    expect(service.determineSignal(buyScore: 1, sellScore: 4), 'SELL');
    expect(service.determineSignal(buyScore: 3, sellScore: 2), 'HOLD');
  });
}

List<Candle> _buildBuySetupCandles() {
  final candles = <Candle>[];
  var close = 90.0;

  for (var index = 0; index < 45; index += 1) {
    close += 0.8;
    candles.add(_candle(index, close - 0.5, close, 1200));
  }

  for (var index = 45; index < 75; index += 1) {
    close -= 0.7;
    candles.add(_candle(index, close + 0.4, close, 1200));
  }

  final recoveryCloses = [106.5, 108.0, 110.4, 114.2, 118.0];
  for (var index = 0; index < recoveryCloses.length; index += 1) {
    final candleIndex = 75 + index;
    final nextClose = recoveryCloses[index];
    final volume = candleIndex == 79 ? 3200.0 : 1400.0;
    candles.add(
      _candle(
        candleIndex,
        candleIndex == 79 ? 110.2 : close - 0.3,
        nextClose,
        volume,
      ),
    );
    close = nextClose;
  }

  return candles;
}

Candle _candle(int index, double open, double close, double volume) {
  final high = (open > close ? open : close) + 1.2;
  final low = (open < close ? open : close) - 1.2;

  return Candle(
    date: DateTime(2024, 1, 1).add(Duration(days: index)),
    open: open,
    high: high,
    low: low,
    close: close,
    volume: volume,
  );
}
