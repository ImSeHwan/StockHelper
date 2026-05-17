class Candle {
  const Candle({
    required this.date,
    required this.open,
    required this.high,
    required this.low,
    required this.close,
    required this.volume,
  });

  factory Candle.fromMap(Map<String, dynamic> map) {
    return Candle(
      date: _parseDate(map['date']) ?? DateTime.fromMillisecondsSinceEpoch(0),
      open: _parseDouble(map['open']) ?? 0,
      high: _parseDouble(map['high']) ?? 0,
      low: _parseDouble(map['low']) ?? 0,
      close: _parseDouble(map['close']) ?? 0,
      volume: _parseDouble(map['volume']) ?? 0,
    );
  }

  final DateTime date;
  final double open;
  final double high;
  final double low;
  final double close;
  final double volume;

  Map<String, dynamic> toMap() {
    return {
      'date': _formatCompactDate(date),
      'open': open,
      'high': high,
      'low': low,
      'close': close,
      'volume': volume,
    };
  }
}

DateTime? _parseDate(Object? value) {
  if (value is DateTime) {
    return value;
  }

  final raw = value?.toString().trim() ?? '';
  if (raw.isEmpty) {
    return null;
  }

  if (raw.length == 8) {
    final year = int.tryParse(raw.substring(0, 4));
    final month = int.tryParse(raw.substring(4, 6));
    final day = int.tryParse(raw.substring(6, 8));
    if (year != null && month != null && day != null) {
      return DateTime(year, month, day);
    }
  }

  return DateTime.tryParse(raw);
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

String _formatCompactDate(DateTime date) {
  return '${date.year.toString().padLeft(4, '0')}'
      '${date.month.toString().padLeft(2, '0')}'
      '${date.day.toString().padLeft(2, '0')}';
}
