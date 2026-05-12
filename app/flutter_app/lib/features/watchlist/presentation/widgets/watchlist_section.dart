import 'package:flutter/material.dart';

import '../../../../core/models/watchlist_item_view_data.dart';

class WatchlistSection extends StatelessWidget {
  const WatchlistSection({
    super.key,
    required this.items,
    required this.onDelete,
    required this.onTapItem,
  });

  final List<WatchlistItemViewData> items;
  final Future<void> Function(String stockSymbol) onDelete;
  final Future<void> Function(WatchlistItemViewData item) onTapItem;

  @override
  Widget build(BuildContext context) {
    return DecoratedBox(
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
      child: Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              '관심종목 목록',
              style: Theme.of(context).textTheme.titleLarge?.copyWith(
                    fontWeight: FontWeight.w700,
                  ),
            ),
            const SizedBox(height: 10),
            Text(
              '현재가는 서버 주기 작업이 저장한 최근 가격을 보여주며, 앱은 로그인 후 1회 조회와 추가/삭제 후 재조회만 수행합니다.',
              style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                    color: const Color(0xFF4F5E5B),
                  ),
            ),
            const SizedBox(height: 16),
            if (items.isEmpty)
              Container(
                width: double.infinity,
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: const Color(0xFFF3F5F4),
                  borderRadius: BorderRadius.circular(16),
                ),
                child: const Text('아직 등록된 관심종목이 없습니다.'),
              )
            else
              ...items.map(
                (item) => Padding(
                  padding: const EdgeInsets.only(bottom: 12),
                  child: WatchlistRow(
                    item: item,
                    onTap: () => onTapItem(item),
                    onDelete: () => onDelete(item.stockSymbol),
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }
}

class WatchlistRow extends StatelessWidget {
  const WatchlistRow({
    super.key,
    required this.item,
    required this.onTap,
    required this.onDelete,
  });

  final WatchlistItemViewData item;
  final Future<void> Function() onTap;
  final Future<void> Function() onDelete;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.white,
      borderRadius: BorderRadius.circular(18),
      child: InkWell(
        borderRadius: BorderRadius.circular(18),
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            border: Border.all(color: const Color(0xFFE1E6E4)),
            borderRadius: BorderRadius.circular(18),
          ),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      '${item.stockName} (${item.stockSymbol})',
                      style: const TextStyle(fontWeight: FontWeight.w700),
                    ),
                    const SizedBox(height: 6),
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          item.averagePurchasePrice == null
                              ? '관심 종목 · 시장 ${item.market}'
                              : '보유 종목 · 평단가 ${item.averagePurchasePrice!.toStringAsFixed(0)} · 시장 ${item.market}',
                        ),
                        const SizedBox(height: 4),
                        Text(
                          item.currentPrice == null
                              ? '최근 현재가가 아직 없습니다'
                              : '현재가 ${_formatPrice(item.currentPrice!)}',
                          style: const TextStyle(fontWeight: FontWeight.w600),
                        ),
                        if (item.currentPriceAsOf != null) ...[
                          const SizedBox(height: 2),
                          Text(
                            '${item.currentPriceAsOf!.year.toString().padLeft(4, '0')}-'
                            '${item.currentPriceAsOf!.month.toString().padLeft(2, '0')}-'
                            '${item.currentPriceAsOf!.day.toString().padLeft(2, '0')} '
                            '${item.currentPriceAsOf!.hour.toString().padLeft(2, '0')}:'
                            '${item.currentPriceAsOf!.minute.toString().padLeft(2, '0')} 기준',
                            style: const TextStyle(
                              color: Color(0xFF4F5E5B),
                              fontSize: 12,
                            ),
                          ),
                        ],
                      ],
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 8),
              Column(
                children: [
                  const Icon(
                    Icons.edit_outlined,
                    size: 18,
                    color: Color(0xFF4F5E5B),
                  ),
                  IconButton(
                    tooltip: '삭제',
                    onPressed: onDelete,
                    icon: const Icon(Icons.delete_outline_rounded),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }

  String _formatPrice(double value) {
    final rounded = value.round();
    final digits = rounded.toString();
    final buffer = StringBuffer();

    for (var index = 0; index < digits.length; index += 1) {
      final reverseIndex = digits.length - index;
      buffer.write(digits[index]);
      if (reverseIndex > 1 && reverseIndex % 3 == 1) {
        buffer.write(',');
      }
    }

    return '${buffer.toString()}원';
  }
}
