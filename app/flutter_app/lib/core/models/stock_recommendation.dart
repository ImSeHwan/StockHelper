class StockRecommendationSnapshot {
  const StockRecommendationSnapshot({
    required this.market,
    required this.universeLabel,
    required this.universeCount,
    required this.topItemCount,
    required this.generatedAt,
    required this.updatedAt,
    required this.items,
  });

  factory StockRecommendationSnapshot.fromMap(Map<String, dynamic> map) {
    final items = map['items'];

    return StockRecommendationSnapshot(
      market: map['market']?.toString() ?? 'KOSPI',
      universeLabel: map['universeLabel']?.toString() ?? 'KOSPI 시총 상위 200',
      universeCount: _parseInt(map['universeCount']) ?? 0,
      topItemCount: _parseInt(map['topItemCount']) ?? 0,
      generatedAt: _parseDateTime(map['generatedAt']),
      updatedAt: _parseDateTime(map['updatedAt']),
      items: items is List
          ? items
                .whereType<Map>()
                .map(
                  (item) => StockRecommendationItem.fromMap(
                    item.cast<String, dynamic>(),
                  ),
                )
                .where((item) => item.stockSymbol.isNotEmpty)
                .toList()
          : const [],
    );
  }

  final String market;
  final String universeLabel;
  final int universeCount;
  final int topItemCount;
  final DateTime? generatedAt;
  final DateTime? updatedAt;
  final List<StockRecommendationItem> items;
}

class StockRecommendationItem {
  const StockRecommendationItem({
    required this.stockSymbol,
    required this.stockName,
    required this.market,
    required this.rank,
    required this.score,
    required this.signal,
    required this.signalLabel,
    required this.summaryReason,
    required this.reasons,
    required this.buyScore,
    required this.sellScore,
    required this.currentPrice,
    required this.marketCap,
    required this.metrics,
    required this.updatedAt,
  });

  factory StockRecommendationItem.fromMap(Map<String, dynamic> map) {
    final reasons = map['reasons'];
    final metrics = map['metrics'];

    return StockRecommendationItem(
      stockSymbol: map['stockSymbol']?.toString() ?? '',
      stockName: map['stockName']?.toString() ?? '',
      market: map['market']?.toString() ?? 'KOSPI',
      rank: _parseInt(map['rank']) ?? 0,
      score: _parseDouble(map['score']) ?? 0,
      signal: map['signal']?.toString() ?? 'HOLD',
      signalLabel: map['signalLabel']?.toString() ?? '',
      summaryReason: map['summaryReason']?.toString() ?? '',
      reasons: reasons is List
          ? reasons.map((item) => item.toString()).where((item) => item.isNotEmpty).toList()
          : const [],
      buyScore: _parseInt(map['buyScore']) ?? 0,
      sellScore: _parseInt(map['sellScore']) ?? 0,
      currentPrice: _parseDouble(map['currentPrice']),
      marketCap: _parseDouble(map['marketCap']),
      metrics: metrics is Map
          ? StockRecommendationMetrics.fromMap(metrics.cast<String, dynamic>())
          : const StockRecommendationMetrics(),
      updatedAt: _parseDateTime(map['updatedAt']),
    );
  }

  final String stockSymbol;
  final String stockName;
  final String market;
  final int rank;
  final double score;
  final String signal;
  final String signalLabel;
  final String summaryReason;
  final List<String> reasons;
  final int buyScore;
  final int sellScore;
  final double? currentPrice;
  final double? marketCap;
  final StockRecommendationMetrics metrics;
  final DateTime? updatedAt;
}

class StockRecommendationMetrics {
  const StockRecommendationMetrics({
    this.ma5,
    this.ma20,
    this.ma60,
    this.rsi,
    this.macd,
    this.signalLine,
    this.upperBand,
    this.middleBand,
    this.lowerBand,
    this.volumeRatio,
    this.latestClose,
    this.latestDate,
    this.marketCap,
  });

  factory StockRecommendationMetrics.fromMap(Map<String, dynamic> map) {
    return StockRecommendationMetrics(
      ma5: _parseDouble(map['ma5']),
      ma20: _parseDouble(map['ma20']),
      ma60: _parseDouble(map['ma60']),
      rsi: _parseDouble(map['rsi']),
      macd: _parseDouble(map['macd']),
      signalLine: _parseDouble(map['signalLine']),
      upperBand: _parseDouble(map['upperBand']),
      middleBand: _parseDouble(map['middleBand']),
      lowerBand: _parseDouble(map['lowerBand']),
      volumeRatio: _parseDouble(map['volumeRatio']),
      latestClose: _parseDouble(map['latestClose']),
      latestDate: map['latestDate']?.toString(),
      marketCap: _parseDouble(map['marketCap']),
    );
  }

  final double? ma5;
  final double? ma20;
  final double? ma60;
  final double? rsi;
  final double? macd;
  final double? signalLine;
  final double? upperBand;
  final double? middleBand;
  final double? lowerBand;
  final double? volumeRatio;
  final double? latestClose;
  final String? latestDate;
  final double? marketCap;
}

DateTime? _parseDateTime(Object? value) {
  if (value is String && value.trim().isNotEmpty) {
    return DateTime.tryParse(value.trim())?.toLocal();
  }

  return null;
}

double? _parseDouble(Object? value) {
  if (value is num) {
    return value.toDouble();
  }

  if (value is String && value.trim().isNotEmpty) {
    return double.tryParse(value.trim());
  }

  return null;
}

int? _parseInt(Object? value) {
  if (value is int) {
    return value;
  }

  if (value is num) {
    return value.toInt();
  }

  if (value is String && value.trim().isNotEmpty) {
    return int.tryParse(value.trim());
  }

  return null;
}
