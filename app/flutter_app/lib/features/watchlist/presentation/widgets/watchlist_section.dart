import 'package:flutter/material.dart';

import '../../../../core/models/watchlist_item_view_data.dart';

class WatchlistSection extends StatelessWidget {
  const WatchlistSection({
    super.key,
    required this.items,
    required this.onDelete,
  });

  final List<WatchlistItemViewData> items;
  final Future<void> Function(String stockSymbol) onDelete;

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
              'Firestore 실시간 구독 대신 로그인 후 1회 조회하고, 추가/삭제 후에만 명시적으로 다시 불러오는 구조입니다.',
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
    required this.onDelete,
  });

  final WatchlistItemViewData item;
  final Future<void> Function() onDelete;

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        border: Border.all(color: const Color(0xFFE1E6E4)),
        borderRadius: BorderRadius.circular(18),
      ),
      child: ListTile(
        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
        title: Text(
          '${item.stockName} (${item.stockSymbol})',
          style: const TextStyle(fontWeight: FontWeight.w700),
        ),
        subtitle: Padding(
          padding: const EdgeInsets.only(top: 6),
          child: Text(
            item.averagePurchasePrice == null
                ? '관심 종목 · 시장 ${item.market}'
                : '보유 종목 · 평단가 ${item.averagePurchasePrice!.toStringAsFixed(0)} · 시장 ${item.market}',
          ),
        ),
        trailing: IconButton(
          tooltip: '삭제',
          onPressed: onDelete,
          icon: const Icon(Icons.delete_outline_rounded),
        ),
      ),
    );
  }
}
