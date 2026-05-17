import 'package:flutter/material.dart';

import '../../../../core/models/stock_recommendation.dart';
import '../../../bootstrap/presentation/bootstrap_status_scaffold.dart';

class SignedInHomeRecommendationsTab extends StatefulWidget {
  const SignedInHomeRecommendationsTab({
    super.key,
    required this.recommendationsFuture,
    required this.onRefresh,
    required this.onOpenDetail,
  });

  final Future<StockRecommendationSnapshot> recommendationsFuture;
  final Future<void> Function() onRefresh;
  final Future<void> Function(StockRecommendationItem item) onOpenDetail;

  @override
  State<SignedInHomeRecommendationsTab> createState() =>
      _SignedInHomeRecommendationsTabState();
}

class _SignedInHomeRecommendationsTabState
    extends State<SignedInHomeRecommendationsTab> {
  String? _expandedStockSymbol;

  @override
  Widget build(BuildContext context) {
    final bottomSafeArea = MediaQuery.paddingOf(context).bottom;

    return FutureBuilder<StockRecommendationSnapshot>(
      future: widget.recommendationsFuture,
      builder: (context, snapshot) {
        if (snapshot.connectionState == ConnectionState.waiting) {
          return const Center(child: CircularProgressIndicator());
        }

        if (snapshot.hasError) {
          return Padding(
            padding: const EdgeInsets.all(24),
            child: BootstrapStatusScaffold(
              title: '추천 종목을 불러오지 못했습니다',
              description: '추천 배치 결과를 읽는 중 오류가 발생했습니다.',
              detail: snapshot.error.toString(),
              accentColor: const Color(0xFF8C3124),
              embedInScaffold: false,
              actionLabel: '다시 시도',
              onAction: widget.onRefresh,
            ),
          );
        }

        final recommendation = snapshot.data;
        if (recommendation == null || recommendation.items.isEmpty) {
          return RefreshIndicator(
            onRefresh: widget.onRefresh,
            child: ListView(
              padding: EdgeInsets.fromLTRB(24, 24, 24, 24 + bottomSafeArea),
              children: [
                Text(
                  '오늘의 추천',
                  style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                        fontWeight: FontWeight.w700,
                      ),
                ),
                const SizedBox(height: 8),
                Text(
                  '아직 오늘의 추천 결과가 없습니다. 장 마감 후 배치가 저장한 Top 10을 이곳에 보여줍니다.',
                  style: Theme.of(context).textTheme.bodyLarge?.copyWith(
                        color: const Color(0xFF4A5A56),
                      ),
                ),
              ],
            ),
          );
        }

        return RefreshIndicator(
          onRefresh: widget.onRefresh,
          child: ListView(
            padding: EdgeInsets.fromLTRB(24, 24, 24, 24 + bottomSafeArea),
            children: [
              Text(
                '오늘의 추천',
                style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                      fontWeight: FontWeight.w700,
                    ),
              ),
              const SizedBox(height: 8),
              Text(
                '${recommendation.universeLabel} 중 기술적 신호가 좋은 종목만 Top ${recommendation.items.length}으로 정리했습니다.',
                style: Theme.of(context).textTheme.bodyLarge?.copyWith(
                      color: const Color(0xFF4A5A56),
                    ),
              ),
              const SizedBox(height: 16),
              _RecommendationSummaryCard(recommendation: recommendation),
              const SizedBox(height: 16),
              ...recommendation.items.map(
                (item) => Padding(
                  padding: const EdgeInsets.only(bottom: 12),
                  child: _RecommendationCard(
                    item: item,
                    isExpanded: _expandedStockSymbol == item.stockSymbol,
                    onToggle: () {
                      setState(() {
                        _expandedStockSymbol =
                            _expandedStockSymbol == item.stockSymbol
                                ? null
                                : item.stockSymbol;
                      });
                    },
                    onOpenDetail: () => widget.onOpenDetail(item),
                  ),
                ),
              ),
            ],
          ),
        );
      },
    );
  }
}

class _RecommendationSummaryCard extends StatelessWidget {
  const _RecommendationSummaryCard({
    required this.recommendation,
  });

  final StockRecommendationSnapshot recommendation;

  @override
  Widget build(BuildContext context) {
    final generatedAt = recommendation.generatedAt;

    return DecoratedBox(
      decoration: BoxDecoration(
        color: const Color(0xFFE7F3EE),
        borderRadius: BorderRadius.circular(24),
      ),
      child: Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              '장 마감 기준 추천 결과',
              style: Theme.of(context).textTheme.titleLarge?.copyWith(
                    fontWeight: FontWeight.w700,
                  ),
            ),
            const SizedBox(height: 10),
            Text(
              '분석 대상 ${recommendation.universeCount}개 · 노출 ${recommendation.topItemCount}개',
            ),
            const SizedBox(height: 4),
            Text(
              generatedAt == null
                  ? '최근 분석 시각 없음'
                  : '최근 분석 ${_formatDateTime(generatedAt)}',
              style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                    color: const Color(0xFF4F5E5B),
                  ),
            ),
          ],
        ),
      ),
    );
  }
}

class _RecommendationCard extends StatelessWidget {
  const _RecommendationCard({
    required this.item,
    required this.isExpanded,
    required this.onToggle,
    required this.onOpenDetail,
  });

  final StockRecommendationItem item;
  final bool isExpanded;
  final VoidCallback onToggle;
  final Future<void> Function() onOpenDetail;

  @override
  Widget build(BuildContext context) {
    final accentColor = switch (item.signal) {
      'BUY' => const Color(0xFF156F63),
      'SELL' => const Color(0xFF8C3124),
      _ => const Color(0xFF667085),
    };

    return DecoratedBox(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(24),
        border: Border.all(color: const Color(0xFFE4E7EC)),
        boxShadow: const [
          BoxShadow(
            blurRadius: 22,
            color: Color(0x120F172A),
            offset: Offset(0, 8),
          ),
        ],
      ),
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          borderRadius: BorderRadius.circular(24),
          onTap: onToggle,
          child: Padding(
            padding: const EdgeInsets.all(20),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    _RankBadge(rank: item.rank, color: accentColor),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            item.stockName,
                            style: Theme.of(context).textTheme.titleLarge?.copyWith(
                                  fontWeight: FontWeight.w700,
                                ),
                          ),
                          const SizedBox(height: 4),
                          Text(
                            '${item.stockSymbol} · ${item.market}',
                            style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                                  color: const Color(0xFF667085),
                                ),
                          ),
                        ],
                      ),
                    ),
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.end,
                      children: [
                        Text(
                          item.signalLabel,
                          style: TextStyle(
                            color: accentColor,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          '점수 ${item.score.toStringAsFixed(2)}',
                          style: Theme.of(context).textTheme.bodyMedium,
                        ),
                      ],
                    ),
                  ],
                ),
                const SizedBox(height: 14),
                Wrap(
                  spacing: 12,
                  runSpacing: 8,
                  children: [
                    _ValueChip(
                      label: '현재가',
                      value: item.currentPrice == null
                          ? '-'
                          : _formatPrice(item.currentPrice!),
                    ),
                    _ValueChip(
                      label: 'RSI',
                      value: _formatMetric(item.metrics.rsi),
                    ),
                    _ValueChip(
                      label: '거래량',
                      value: item.metrics.volumeRatio == null
                          ? '-'
                          : '${item.metrics.volumeRatio!.toStringAsFixed(2)}배',
                    ),
                  ],
                ),
                const SizedBox(height: 14),
                Text(
                  item.summaryReason,
                  style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                        color: const Color(0xFF344054),
                      ),
                ),
                const SizedBox(height: 8),
                Row(
                  children: [
                    TextButton.icon(
                      onPressed: onToggle,
                      icon: Icon(
                        isExpanded
                            ? Icons.keyboard_arrow_up_rounded
                            : Icons.keyboard_arrow_down_rounded,
                      ),
                      label: Text(isExpanded ? '근거 접기' : '왜 이 순위인지 보기'),
                    ),
                  ],
                ),
                AnimatedCrossFade(
                  firstChild: const SizedBox.shrink(),
                  secondChild: _RecommendationExpandedBody(
                    item: item,
                    onOpenDetail: onOpenDetail,
                  ),
                  crossFadeState: isExpanded
                      ? CrossFadeState.showSecond
                      : CrossFadeState.showFirst,
                  duration: const Duration(milliseconds: 180),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _RecommendationExpandedBody extends StatelessWidget {
  const _RecommendationExpandedBody({
    required this.item,
    required this.onOpenDetail,
  });

  final StockRecommendationItem item;
  final Future<void> Function() onOpenDetail;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Divider(height: 24),
        Text(
          '순위 근거',
          style: Theme.of(context).textTheme.titleMedium?.copyWith(
                fontWeight: FontWeight.w700,
              ),
        ),
        const SizedBox(height: 10),
        ...item.reasons.map(
          (reason) => Padding(
            padding: const EdgeInsets.only(bottom: 6),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Padding(
                  padding: EdgeInsets.only(top: 7),
                  child: Icon(Icons.circle, size: 6, color: Color(0xFF156F63)),
                ),
                const SizedBox(width: 8),
                Expanded(child: Text(reason)),
              ],
            ),
          ),
        ),
        const SizedBox(height: 12),
        Wrap(
          spacing: 12,
          runSpacing: 12,
          children: [
            _MetricCard(label: 'MA20', value: _formatMetric(item.metrics.ma20)),
            _MetricCard(label: 'MA60', value: _formatMetric(item.metrics.ma60)),
            _MetricCard(label: 'MACD', value: _formatMetric(item.metrics.macd)),
            _MetricCard(
              label: 'Signal',
              value: _formatMetric(item.metrics.signalLine),
            ),
            _MetricCard(label: 'RSI', value: _formatMetric(item.metrics.rsi)),
            _MetricCard(
              label: '기준일',
              value: item.metrics.latestDate ?? '-',
            ),
          ],
        ),
        const SizedBox(height: 16),
        Align(
          alignment: Alignment.centerRight,
          child: FilledButton.tonalIcon(
            onPressed: onOpenDetail,
            icon: const Icon(Icons.open_in_new_rounded),
            label: const Text('종목 상세 보기'),
          ),
        ),
      ],
    );
  }
}

class _RankBadge extends StatelessWidget {
  const _RankBadge({
    required this.rank,
    required this.color,
  });

  final int rank;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: 48,
      height: 48,
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.12),
        borderRadius: BorderRadius.circular(16),
      ),
      alignment: Alignment.center,
      child: Text(
        '$rank',
        style: TextStyle(
          color: color,
          fontWeight: FontWeight.w800,
          fontSize: 18,
        ),
      ),
    );
  }
}

class _ValueChip extends StatelessWidget {
  const _ValueChip({
    required this.label,
    required this.value,
  });

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return DecoratedBox(
      decoration: BoxDecoration(
        color: const Color(0xFFF2F4F7),
        borderRadius: BorderRadius.circular(999),
      ),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
        child: Text('$label  $value'),
      ),
    );
  }
}

class _MetricCard extends StatelessWidget {
  const _MetricCard({
    required this.label,
    required this.value,
  });

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: 104,
      child: DecoratedBox(
        decoration: BoxDecoration(
          color: const Color(0xFFF8FAFC),
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: const Color(0xFFE4E7EC)),
        ),
        child: Padding(
          padding: const EdgeInsets.all(12),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                label,
                style: Theme.of(context).textTheme.bodySmall?.copyWith(
                      color: const Color(0xFF667085),
                    ),
              ),
              const SizedBox(height: 6),
              Text(
                value,
                style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                      fontWeight: FontWeight.w700,
                    ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

String _formatDateTime(DateTime value) {
  final year = value.year.toString().padLeft(4, '0');
  final month = value.month.toString().padLeft(2, '0');
  final day = value.day.toString().padLeft(2, '0');
  final hour = value.hour.toString().padLeft(2, '0');
  final minute = value.minute.toString().padLeft(2, '0');
  return '$year-$month-$day $hour:$minute';
}

String _formatPrice(double value) {
  return '${value.round().toString().replaceAllMapped(
        RegExp(r'\B(?=(\d{3})+(?!\d))'),
        (match) => ',',
      )}원';
}

String _formatMetric(double? value) {
  if (value == null) {
    return '-';
  }

  return value.toStringAsFixed(2);
}
