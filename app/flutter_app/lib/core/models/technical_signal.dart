class TechnicalSignal {
  const TechnicalSignal({
    required this.signal,
    required this.signalLabel,
    required this.description,
    required this.buyScore,
    required this.sellScore,
    required this.rsi,
    required this.macd,
    required this.signalLine,
    required this.ma5,
    required this.ma20,
    required this.ma60,
    required this.upperBand,
    required this.middleBand,
    required this.lowerBand,
    required this.volumeRatio,
    required this.latestClose,
    required this.latestDate,
    required this.reason,
  });

  final String signal;
  final String signalLabel;
  final String description;
  final int buyScore;
  final int sellScore;
  final double rsi;
  final double macd;
  final double signalLine;
  final double ma5;
  final double ma20;
  final double ma60;
  final double upperBand;
  final double middleBand;
  final double lowerBand;
  final double volumeRatio;
  final double latestClose;
  final DateTime latestDate;
  final String reason;
}
