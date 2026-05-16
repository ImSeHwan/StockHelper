class StockAnalysisMetric {
  const StockAnalysisMetric({
    required this.label,
    required this.value,
  });

  factory StockAnalysisMetric.fromMap(Map<String, dynamic> map) {
    return StockAnalysisMetric(
      label: map['label']?.toString() ?? '',
      value: map['value']?.toString() ?? '',
    );
  }

  final String label;
  final String value;
}

class StockAnalysisRow {
  const StockAnalysisRow({
    required this.date,
    required this.metrics,
    required this.raw,
  });

  factory StockAnalysisRow.fromMap(Map<String, dynamic> map) {
    final metrics = map['metrics'];
    final raw = map['raw'];

    return StockAnalysisRow(
      date: map['date']?.toString(),
      metrics: metrics is List
          ? metrics
              .whereType<Map>()
              .map((item) => StockAnalysisMetric.fromMap(item.cast<String, dynamic>()))
              .where((item) => item.label.isNotEmpty && item.value.isNotEmpty)
              .toList()
          : const [],
      raw: raw is Map ? raw.cast<String, dynamic>() : const <String, dynamic>{},
    );
  }

  final String? date;
  final List<StockAnalysisMetric> metrics;
  final Map<String, dynamic> raw;
}

class StockAnalysisSection {
  const StockAnalysisSection({
    required this.title,
    required this.trId,
    required this.path,
    required this.fetchedAt,
    required this.summary,
    required this.latestDate,
    required this.rows,
  });

  factory StockAnalysisSection.fromMap(Map<String, dynamic> map) {
    final rows = map['rows'];

    return StockAnalysisSection(
      title: map['title']?.toString() ?? '',
      trId: map['trId']?.toString() ?? '',
      path: map['path']?.toString() ?? '',
      fetchedAt: _parseDateTime(map['fetchedAt']),
      summary: map['summary']?.toString() ?? '',
      latestDate: map['latestDate']?.toString(),
      rows: rows is List
          ? rows
              .whereType<Map>()
              .map((item) => StockAnalysisRow.fromMap(item.cast<String, dynamic>()))
              .toList()
          : const [],
    );
  }

  final DateTime? fetchedAt;
  final String title;
  final String trId;
  final String path;
  final String summary;
  final String? latestDate;
  final List<StockAnalysisRow> rows;
}

class StockAnalysisSnapshot {
  const StockAnalysisSnapshot({
    required this.stockSymbol,
    required this.stockName,
    required this.market,
    required this.fetchedAt,
    required this.updatedAt,
    required this.supplyTrend,
    required this.programTrade,
  });

  factory StockAnalysisSnapshot.fromMap(Map<String, dynamic> map) {
    final supplyTrend = map['supplyTrend'];
    final programTrade = map['programTrade'];

    return StockAnalysisSnapshot(
      stockSymbol: map['stockSymbol']?.toString() ?? '',
      stockName: map['stockName']?.toString() ?? '',
      market: map['market']?.toString() ?? 'domestic',
      fetchedAt: _parseDateTime(map['fetchedAt']),
      updatedAt: _parseDateTime(map['updatedAt']),
      supplyTrend: supplyTrend is Map
          ? StockAnalysisSupplyTrend.fromMap(supplyTrend.cast<String, dynamic>())
          : const StockAnalysisSupplyTrend(),
      programTrade: programTrade is Map
          ? StockAnalysisProgramTrend.fromMap(programTrade.cast<String, dynamic>())
          : const StockAnalysisProgramTrend(),
    );
  }

  final String stockSymbol;
  final String stockName;
  final String market;
  final DateTime? fetchedAt;
  final DateTime? updatedAt;
  final StockAnalysisSupplyTrend supplyTrend;
  final StockAnalysisProgramTrend programTrade;
}

class StockAnalysisSupplyTrend {
  const StockAnalysisSupplyTrend({
    this.investorTradeByStockDaily,
    this.foreignBrokerPurchaseTrend,
  });

  factory StockAnalysisSupplyTrend.fromMap(Map<String, dynamic> map) {
    return StockAnalysisSupplyTrend(
      investorTradeByStockDaily: _section(map['investorTradeByStockDaily']),
      foreignBrokerPurchaseTrend: _section(map['foreignBrokerPurchaseTrend']),
    );
  }

  final StockAnalysisSection? investorTradeByStockDaily;
  final StockAnalysisSection? foreignBrokerPurchaseTrend;
}

class StockAnalysisProgramTrend {
  const StockAnalysisProgramTrend({
    this.programTradeByStock,
    this.programTradeByStockDaily,
  });

  factory StockAnalysisProgramTrend.fromMap(Map<String, dynamic> map) {
    return StockAnalysisProgramTrend(
      programTradeByStock: _section(map['programTradeByStock']),
      programTradeByStockDaily: _section(map['programTradeByStockDaily']),
    );
  }

  final StockAnalysisSection? programTradeByStock;
  final StockAnalysisSection? programTradeByStockDaily;
}

StockAnalysisSection? _section(Object? value) {
  if (value is Map) {
    return StockAnalysisSection.fromMap(value.cast<String, dynamic>());
  }

  return null;
}

DateTime? _parseDateTime(Object? value) {
  if (value is String && value.trim().isNotEmpty) {
    final parsed = DateTime.tryParse(value.trim());
    if (parsed != null && parsed.isUtc) {
      return parsed.toLocal();
    }
    return parsed;
  }

  return null;
}
