String formatAnalysisMetricValue(String value) {
  final trimmed = value.trim();
  if (trimmed.isEmpty) {
    return trimmed;
  }

  if (trimmed.endsWith('주')) {
    final sign = trimmed.startsWith('-')
        ? '-'
        : trimmed.startsWith('+')
        ? '+'
        : '';
    final numberPart = trimmed
        .replaceFirst(RegExp(r'^[+-]'), '')
        .replaceAll('주', '')
        .replaceAll(',', '');
    final parsed = double.tryParse(numberPart);
    if (parsed == null) {
      return trimmed;
    }

    return '$sign${_formatCompactNumber(parsed, quantity: true)}';
  }

  if (trimmed.endsWith('원')) {
    final sign = trimmed.startsWith('-')
        ? '-'
        : trimmed.startsWith('+')
        ? '+'
        : '';
    final numberPart = trimmed
        .replaceFirst(RegExp(r'^[+-]'), '')
        .replaceAll('원', '')
        .replaceAll(',', '');
    final parsed = double.tryParse(numberPart);
    if (parsed == null) {
      return trimmed;
    }

    return '$sign${_formatCompactCurrency(parsed)}';
  }

  return trimmed;
}

String formatAnalysisSummary(String sectionTitle, String summary) {
  if (!sectionTitle.contains('프로그램매매추이')) {
    return summary;
  }

  return summary.split(' / ').map(_formatProgramSummarySegment).join(' / ');
}

String formatPrice(double? value) {
  if (value == null) {
    return '-';
  }

  return '${_formatThousands(value.round())}원';
}

String formatDecimal(double? value) {
  if (value == null) {
    return '-';
  }

  return value.toStringAsFixed(2).replaceFirst(RegExp(r'\.?0+$'), '');
}

String formatVolume(double? value) {
  if (value == null) {
    return '-';
  }

  return '${_formatThousands(value.round())}주';
}

String formatMarketCap(double? value) {
  if (value == null) {
    return '-';
  }

  final amountInEok = value.round();
  final eok = amountInEok % 10000;
  final jok = amountInEok ~/ 10000;
  final buffer = StringBuffer();

  if (jok > 0) {
    buffer.write('$jok조');
  }

  if (eok > 0) {
    if (buffer.isNotEmpty) {
      buffer.write(' ');
    }
    buffer.write('${_formatThousands(eok)}억원');
  }

  return buffer.isEmpty ? '0억원' : buffer.toString();
}

String formatDateTime(DateTime? value) {
  if (value == null) {
    return '-';
  }

  final local = value.toLocal();
  return '${local.year.toString().padLeft(4, '0')}-'
      '${local.month.toString().padLeft(2, '0')}-'
      '${local.day.toString().padLeft(2, '0')} '
      '${local.hour.toString().padLeft(2, '0')}:'
      '${local.minute.toString().padLeft(2, '0')}';
}

String formatCompactDate(String? value) {
  if (value == null || value.length != 8) {
    return value ?? '-';
  }

  return '${value.substring(0, 4)}-${value.substring(4, 6)}-${value.substring(6, 8)}';
}

String formatCompactDateFromDateTime(DateTime? value) {
  if (value == null) {
    return '-';
  }

  final local = value.toLocal();
  return '${local.year.toString().padLeft(4, '0')}-'
      '${local.month.toString().padLeft(2, '0')}-'
      '${local.day.toString().padLeft(2, '0')}';
}

String formatPercent(double? value, {int fractionDigits = 1}) {
  if (value == null) {
    return '-';
  }

  return '${value.toStringAsFixed(fractionDigits).replaceFirst(RegExp(r'\.?0+$'), '')}%';
}

String _formatCompactNumber(double value, {required bool quantity}) {
  if (quantity) {
    if (value >= 100000000) {
      return '${_formatCompactDecimal(value / 100000000)}억주';
    }

    if (value >= 10000) {
      return '${_formatCompactDecimal(value / 10000)}만주';
    }

    return '${value.round()}주';
  }

  if (value >= 1000000000000) {
    return '${_formatCompactDecimal(value / 1000000000000)}조';
  }

  if (value >= 100000000) {
    return '${_formatCompactDecimal(value / 100000000)}억';
  }

  if (value >= 10000) {
    return '${_formatCompactDecimal(value / 10000)}만';
  }

  return '${value.round()}원';
}

String _formatCompactCurrency(double value) {
  if (value >= 1000000000000) {
    return '${_formatCompactDecimal(value / 1000000000000)}조';
  }

  if (value >= 100000000) {
    return '${_formatCompactDecimal(value / 100000000)}억';
  }

  if (value >= 10000) {
    return '${_formatCompactDecimal(value / 10000)}만';
  }

  return '${value.round()}원';
}

String _formatProgramSummarySegment(String segment) {
  const prefix = '프로그램 금액 ';
  if (!segment.startsWith(prefix)) {
    return segment;
  }

  final rawValue = segment.substring(prefix.length).trim();
  if (rawValue.isEmpty) {
    return segment;
  }

  final normalized = rawValue.replaceAll(',', '').replaceAll('원', '');
  final parsed = double.tryParse(normalized);
  if (parsed == null) {
    return segment;
  }

  return '$prefix${_formatCompactCurrency(parsed)}';
}

String _formatCompactDecimal(double value) {
  if (value >= 100) {
    return value.round().toString();
  }

  if (value >= 10) {
    return value.toStringAsFixed(1).replaceFirst(RegExp(r'\.0$'), '');
  }

  return value.toStringAsFixed(2).replaceFirst(RegExp(r'\.?0+$'), '');
}

String _formatThousands(int value) {
  return value.toString().replaceAllMapped(
    RegExp(r'\B(?=(\d{3})+(?!\d))'),
    (match) => ',',
  );
}
