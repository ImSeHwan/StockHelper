import 'package:flutter/material.dart';

import '../../../../core/models/watchlist_item_view_data.dart';
import '../../../../core/services/backend_gateway.dart';
import '../widgets/watchlist_item_form_sheet.dart';

class StockDetailPage extends StatefulWidget {
  const StockDetailPage({
    super.key,
    required this.item,
    required this.backendGateway,
    this.onChanged,
  });

  final WatchlistItemViewData item;
  final BackendGateway backendGateway;
  final Future<void> Function()? onChanged;

  @override
  State<StockDetailPage> createState() => _StockDetailPageState();
}

class _StockDetailPageState extends State<StockDetailPage> {
  late WatchlistItemViewData _item = widget.item;
  bool _isSaving = false;

  Future<void> _editWatchlistItem() async {
    final request = await showWatchlistItemFormSheet(
      context: context,
      stockSymbol: _item.stockSymbol,
      stockName: _item.stockName,
      market: _item.market,
      title: '관심종목 수정',
      submitLabel: '변경사항 저장',
      initialAveragePurchasePrice: _item.averagePurchasePrice,
    );

    if (request == null || !mounted) {
      return;
    }

    setState(() {
      _isSaving = true;
    });

    try {
      await widget.backendGateway.upsertWatchlistItem(request);
      if (!mounted) {
        return;
      }

      setState(() {
        _item = WatchlistItemViewData(
          stockSymbol: _item.stockSymbol,
          stockName: _item.stockName,
          market: _item.market,
          averagePurchasePrice: request.averagePurchasePrice,
          notificationsEnabled: _item.notificationsEnabled,
          currentPrice: _item.currentPrice,
          currentPriceAsOf: _item.currentPriceAsOf,
          currentDayHighPrice: _item.currentDayHighPrice,
          currentDayLowPrice: _item.currentDayLowPrice,
          per: _item.per,
          pbr: _item.pbr,
          marketCap: _item.marketCap,
          volume: _item.volume,
          addedAt: _item.addedAt,
          lowestPriceSinceAdded: _item.lowestPriceSinceAdded,
          highestPriceSinceOwned: _item.highestPriceSinceOwned,
          lastRiseAlertReferencePrice: _item.lastRiseAlertReferencePrice,
          lastDropAlertReferencePrice: _item.lastDropAlertReferencePrice,
        );
      });
      await widget.onChanged?.call();
    } finally {
      if (mounted) {
        setState(() {
          _isSaving = false;
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final bottomSafeArea = MediaQuery.paddingOf(context).bottom;

    return Scaffold(
      appBar: AppBar(
        title: Text(_item.stockName),
        actions: [
          IconButton(
            tooltip: '수정',
            onPressed: _isSaving ? null : _editWatchlistItem,
            icon: _isSaving
                ? const SizedBox(
                    width: 18,
                    height: 18,
                    child: CircularProgressIndicator(strokeWidth: 2),
                  )
                : const Icon(Icons.edit_outlined),
          ),
        ],
      ),
      body: ListView(
        padding: EdgeInsets.fromLTRB(24, 24, 24, 24 + bottomSafeArea),
        children: [
          _HeroCard(item: _item),
          const SizedBox(height: 16),
          _SectionCard(
            title: '현재가 / 시세',
            children: [
              _MetricRow(label: '현재가', value: _formatPrice(_item.currentPrice)),
              _MetricRow(label: '현재가 기준 시각', value: _formatDateTime(_item.currentPriceAsOf)),
              _MetricRow(label: '당일 최고가', value: _formatPrice(_item.currentDayHighPrice)),
              _MetricRow(label: '당일 최저가', value: _formatPrice(_item.currentDayLowPrice)),
              _MetricRow(label: 'PER', value: _formatDecimal(_item.per)),
              _MetricRow(label: 'PBR', value: _formatDecimal(_item.pbr)),
              _MetricRow(label: '시가총액', value: _formatMarketCap(_item.marketCap)),
              _MetricRow(label: '거래량', value: _formatVolume(_item.volume)),
            ],
          ),
          const SizedBox(height: 16),
          _SectionCard(
            title: '보유 / 추적 정보',
            children: [
              _MetricRow(label: '종목코드', value: _item.stockSymbol),
              _MetricRow(label: '종목명', value: _item.stockName),
              _MetricRow(label: '시장', value: _item.market),
              _MetricRow(label: '평단가', value: _formatPrice(_item.averagePurchasePrice)),
              _MetricRow(label: '관심종목 등록일', value: _formatDateTime(_item.addedAt)),
              _MetricRow(
                label: '기준 최저가',
                value: _formatPrice(_item.lowestPriceSinceAdded),
              ),
              _MetricRow(
                label: '보유 후 최고가',
                value: _formatPrice(_item.highestPriceSinceOwned),
              ),
            ],
          ),
          const SizedBox(height: 16),
          _SectionCard(
            title: '알림 상태',
            children: [
              _MetricRow(
                label: '알림 사용',
                value: _item.notificationsEnabled ? '켜짐' : '꺼짐',
              ),
              _MetricRow(
                label: '상승 기준 최고가',
                value: _formatPrice(_item.lastRiseAlertReferencePrice),
              ),
              _MetricRow(
                label: '하락 기준 최고가',
                value: _formatPrice(_item.lastDropAlertReferencePrice),
              ),
            ],
          ),
        ],
      ),
    );
  }

  String _formatPrice(double? value) {
    if (value == null) {
      return '-';
    }

    final rounded = value.round().toString();
    final buffer = StringBuffer();

    for (var index = 0; index < rounded.length; index += 1) {
      final reverseIndex = rounded.length - index;
      buffer.write(rounded[index]);
      if (reverseIndex > 1 && reverseIndex % 3 == 1) {
        buffer.write(',');
      }
    }

    return '${buffer.toString()}원';
  }

  String _formatDecimal(double? value) {
    if (value == null) {
      return '-';
    }

    final fixed = value.toStringAsFixed(2);
    return fixed.replaceFirst(RegExp(r'\.?0+$'), '');
  }

  String _formatVolume(double? value) {
    if (value == null) {
      return '-';
    }

    final digits = value.round().toString();
    final buffer = StringBuffer();

    for (var index = 0; index < digits.length; index += 1) {
      final reverseIndex = digits.length - index;
      buffer.write(digits[index]);
      if (reverseIndex > 1 && reverseIndex % 3 == 1) {
        buffer.write(',');
      }
    }

    return '${buffer.toString()}주';
  }

  String _formatMarketCap(double? value) {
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

    if (buffer.isEmpty) {
      return '0억원';
    }

    return buffer.toString();
  }

  String _formatThousands(int value) {
    final digits = value.toString();
    final buffer = StringBuffer();

    for (var index = 0; index < digits.length; index += 1) {
      final reverseIndex = digits.length - index;
      buffer.write(digits[index]);
      if (reverseIndex > 1 && reverseIndex % 3 == 1) {
        buffer.write(',');
      }
    }

    return buffer.toString();
  }

  String _formatDateTime(DateTime? value) {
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
}

class _HeroCard extends StatelessWidget {
  const _HeroCard({required this.item});

  final WatchlistItemViewData item;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          colors: [Color(0xFF16332A), Color(0xFF5F7C28)],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.circular(28),
        boxShadow: const [
          BoxShadow(
            blurRadius: 30,
            color: Color(0x22000000),
            offset: Offset(0, 12),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            item.stockName,
            style: Theme.of(context).textTheme.headlineMedium?.copyWith(
                  color: Colors.white,
                  fontWeight: FontWeight.w800,
                ),
          ),
          const SizedBox(height: 6),
          Text(
            '${item.stockSymbol} · ${item.market}',
            style: Theme.of(context).textTheme.bodyLarge?.copyWith(
                  color: Colors.white.withValues(alpha: 0.84),
                ),
          ),
          const SizedBox(height: 18),
          Text(
            '현재가',
            style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                  color: Colors.white.withValues(alpha: 0.78),
                ),
          ),
          const SizedBox(height: 4),
          Text(
            _formatPrice(item.currentPrice),
            style: Theme.of(context).textTheme.displaySmall?.copyWith(
                  color: Colors.white,
                  fontWeight: FontWeight.w800,
                ),
          ),
          const SizedBox(height: 6),
          Text(
            item.currentPriceAsOf == null
                ? '현재가 기준 시각 없음'
                : '${item.currentPriceAsOf!.year.toString().padLeft(4, '0')}-'
                    '${item.currentPriceAsOf!.month.toString().padLeft(2, '0')}-'
                    '${item.currentPriceAsOf!.day.toString().padLeft(2, '0')} '
                    '${item.currentPriceAsOf!.hour.toString().padLeft(2, '0')}:'
                    '${item.currentPriceAsOf!.minute.toString().padLeft(2, '0')} 기준',
            style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                  color: Colors.white.withValues(alpha: 0.8),
                ),
          ),
        ],
      ),
    );
  }

  String _formatPrice(double? value) {
    if (value == null) {
      return '-';
    }

    final rounded = value.round().toString();
    final buffer = StringBuffer();

    for (var index = 0; index < rounded.length; index += 1) {
      final reverseIndex = rounded.length - index;
      buffer.write(rounded[index]);
      if (reverseIndex > 1 && reverseIndex % 3 == 1) {
        buffer.write(',');
      }
    }

    return '${buffer.toString()}원';
  }
}

class _SectionCard extends StatelessWidget {
  const _SectionCard({
    required this.title,
    required this.children,
  });

  final String title;
  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(24),
        boxShadow: const [
          BoxShadow(
            blurRadius: 28,
            color: Color(0x10000000),
            offset: Offset(0, 10),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            title,
            style: Theme.of(context).textTheme.titleLarge?.copyWith(
                  fontWeight: FontWeight.w700,
                ),
          ),
          const SizedBox(height: 14),
          ...children.expand((widget) => [widget, const SizedBox(height: 10)]).toList()
            ..removeLast(),
        ],
      ),
    );
  }
}

class _MetricRow extends StatelessWidget {
  const _MetricRow({
    required this.label,
    required this.value,
  });

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        SizedBox(
          width: 150,
          child: Text(
            label,
            style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                  fontWeight: FontWeight.w600,
                  color: const Color(0xFF21302A),
                ),
          ),
        ),
        Expanded(
          child: Text(
            value,
            style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                  color: const Color(0xFF364743),
                ),
          ),
        ),
      ],
    );
  }
}
