import 'package:flutter/material.dart';

import '../../../../core/models/stock_analysis_snapshot.dart';
import '../../../../core/models/watchlist_item_view_data.dart';
import 'stock_detail_formatters.dart';

class StockDetailView extends StatelessWidget {
  const StockDetailView({
    super.key,
    required this.item,
    required this.analysisSnapshotFuture,
    required this.isSaving,
    required this.onEdit,
  });

  final WatchlistItemViewData item;
  final Future<StockAnalysisSnapshot> analysisSnapshotFuture;
  final bool isSaving;
  final Future<void> Function() onEdit;

  @override
  Widget build(BuildContext context) {
    final bottomSafeArea = MediaQuery.paddingOf(context).bottom;

    return DefaultTabController(
      length: 3,
      child: Scaffold(
        backgroundColor: const Color(0xFFF5F7FB),
        appBar: AppBar(
          title: Text(item.stockName),
          actions: [
            IconButton(
              tooltip: '수정',
              onPressed: isSaving ? null : () => onEdit(),
              icon: isSaving
                  ? const SizedBox(
                      width: 18,
                      height: 18,
                      child: CircularProgressIndicator(strokeWidth: 2),
                    )
                  : const Icon(Icons.edit_outlined),
            ),
          ],
        ),
        body: Column(
          children: [
            Expanded(
              child: FutureBuilder<StockAnalysisSnapshot>(
                future: analysisSnapshotFuture,
                builder: (context, snapshot) {
                  final analysis = snapshot.data;
                  final analysisError =
                      snapshot.connectionState == ConnectionState.done &&
                      (snapshot.hasError || !snapshot.hasData);

                  return NestedScrollView(
                    headerSliverBuilder: (context, innerBoxIsScrolled) {
                      return [
                        SliverToBoxAdapter(
                          child: Padding(
                            padding: const EdgeInsets.fromLTRB(20, 20, 20, 12),
                            child: Column(
                              children: [
                                _HeroCard(item: item),
                                const SizedBox(height: 14),
                                _QuickStatsGrid(item: item),
                              ],
                            ),
                          ),
                        ),
                        SliverPersistentHeader(
                          pinned: true,
                          delegate: _TabBarHeaderDelegate(
                            child: Container(
                              color: const Color(0xFFF5F7FB),
                              padding: const EdgeInsets.fromLTRB(20, 0, 20, 10),
                              child: const _SegmentedTabBar(),
                            ),
                          ),
                        ),
                      ];
                    },
                    body: Padding(
                      padding: EdgeInsets.fromLTRB(20, 6, 20, 20 + bottomSafeArea),
                      child: TabBarView(
                        children: [
                          _TabScrollView(
                            child: _OverviewTab(item: item),
                          ),
                          _TabScrollView(
                            child: _AnalysisTab(
                              title: '수급 동향',
                              loading: snapshot.connectionState != ConnectionState.done,
                              showError: analysisError,
                              sections: [
                                analysis?.supplyTrend.investorTradeByStockDaily,
                                analysis?.supplyTrend.foreignBrokerPurchaseTrend,
                              ],
                            ),
                          ),
                          _TabScrollView(
                            child: _AnalysisTab(
                              title: '프로그램매매',
                              loading: snapshot.connectionState != ConnectionState.done,
                              showError: analysisError,
                              sections: [
                                analysis?.programTrade.programTradeByStock,
                                analysis?.programTrade.programTradeByStockDaily,
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                  );
                },
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _SegmentedTabBar extends StatelessWidget {
  const _SegmentedTabBar();

  @override
  Widget build(BuildContext context) {
    return Container(
      height: 48,
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: const Color(0xFFE4E7EC)),
      ),
      child: TabBar(
        dividerColor: Colors.transparent,
        isScrollable: false,
        indicatorSize: TabBarIndicatorSize.tab,
        indicatorPadding: EdgeInsets.zero,
        indicator: BoxDecoration(
          color: const Color(0xFF111827),
          borderRadius: BorderRadius.circular(14),
        ),
        labelColor: Colors.white,
        unselectedLabelColor: const Color(0xFF667085),
        labelStyle: const TextStyle(
          fontSize: 13,
          fontWeight: FontWeight.w700,
        ),
        unselectedLabelStyle: const TextStyle(
          fontSize: 13,
          fontWeight: FontWeight.w600,
        ),
        tabs: const [
          Tab(text: '개요'),
          Tab(text: '수급'),
          Tab(text: '프로그램'),
        ],
      ),
    );
  }
}

class _TabBarHeaderDelegate extends SliverPersistentHeaderDelegate {
  const _TabBarHeaderDelegate({required this.child});

  final Widget child;

  @override
  double get minExtent => 58;

  @override
  double get maxExtent => 58;

  @override
  Widget build(
    BuildContext context,
    double shrinkOffset,
    bool overlapsContent,
  ) {
    return child;
  }

  @override
  bool shouldRebuild(covariant _TabBarHeaderDelegate oldDelegate) {
    return oldDelegate.child != child;
  }
}

class _TabScrollView extends StatelessWidget {
  const _TabScrollView({required this.child});

  final Widget child;

  @override
  Widget build(BuildContext context) {
    return SingleChildScrollView(
      physics: const BouncingScrollPhysics(),
      child: child,
    );
  }
}

class _HeroCard extends StatelessWidget {
  const _HeroCard({required this.item});

  final WatchlistItemViewData item;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(22),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          colors: [Color(0xFF0F172A), Color(0xFF1D4ED8), Color(0xFF38BDF8)],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.circular(28),
        boxShadow: const [
          BoxShadow(
            blurRadius: 26,
            color: Color(0x241D4ED8),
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
                  color: Colors.white.withValues(alpha: 0.82),
                ),
          ),
          const SizedBox(height: 22),
          Text(
            formatPrice(item.currentPrice),
            style: Theme.of(context).textTheme.displaySmall?.copyWith(
                  color: Colors.white,
                  fontWeight: FontWeight.w900,
                ),
          ),
          const SizedBox(height: 8),
          Text(
            item.currentPriceAsOf == null
                ? '시세 기준 시각 없음'
                : '${formatDateTime(item.currentPriceAsOf)} 기준',
            style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                  color: Colors.white.withValues(alpha: 0.8),
                ),
          ),
        ],
      ),
    );
  }
}

class _QuickStatsGrid extends StatelessWidget {
  const _QuickStatsGrid({required this.item});

  final WatchlistItemViewData item;

  @override
  Widget build(BuildContext context) {
    final stats = [
      ('PER', formatDecimal(item.per)),
      ('PBR', formatDecimal(item.pbr)),
      ('시총', formatMarketCap(item.marketCap)),
      ('거래량', formatVolume(item.volume)),
    ];

    return LayoutBuilder(
      builder: (context, constraints) {
        final cardWidth = (constraints.maxWidth - 8) / 2;
        return Wrap(
          spacing: 8,
          runSpacing: 8,
          children: stats
              .map(
                (entry) => SizedBox(
                  width: cardWidth,
                  child: _QuickStatCard(
                    label: entry.$1,
                    value: entry.$2,
                  ),
                ),
              )
              .toList(),
        );
      },
    );
  }
}

class _QuickStatCard extends StatelessWidget {
  const _QuickStatCard({
    required this.label,
    required this.value,
  });

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: const Color(0xFFE4E7EC)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisSize: MainAxisSize.min,
        children: [
          Text(
            label,
            style: Theme.of(context).textTheme.labelMedium?.copyWith(
                  color: const Color(0xFF667085),
                  fontWeight: FontWeight.w700,
                ),
          ),
          const SizedBox(height: 8),
          Text(
            value,
            style: Theme.of(context).textTheme.titleMedium?.copyWith(
                  fontWeight: FontWeight.w800,
                  color: const Color(0xFF101828),
                ),
          ),
        ],
      ),
    );
  }
}

class _OverviewTab extends StatelessWidget {
  const _OverviewTab({required this.item});

  final WatchlistItemViewData item;

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        _SectionCard(
          title: '시세',
          children: [
            _MetricRow(label: '현재가', value: formatPrice(item.currentPrice)),
            _MetricRow(label: '당일 최고가', value: formatPrice(item.currentDayHighPrice)),
            _MetricRow(label: '당일 최저가', value: formatPrice(item.currentDayLowPrice)),
            _MetricRow(label: '현재가 기준 시각', value: formatDateTime(item.currentPriceAsOf)),
          ],
        ),
        const SizedBox(height: 14),
        _SectionCard(
          title: '기본 정보',
          children: [
            _MetricRow(label: '종목코드', value: item.stockSymbol),
            _MetricRow(label: '종목명', value: item.stockName),
            _MetricRow(label: '시장', value: item.market),
            _MetricRow(label: '시가총액', value: formatMarketCap(item.marketCap)),
            _MetricRow(label: '거래량', value: formatVolume(item.volume)),
          ],
        ),
        const SizedBox(height: 14),
        _SectionCard(
          title: '보유 / 추적 정보',
          children: [
            _MetricRow(label: '평단가', value: formatPrice(item.averagePurchasePrice)),
            _MetricRow(label: '관심종목 등록일', value: formatDateTime(item.addedAt)),
            _MetricRow(label: '기준 최저가', value: formatPrice(item.lowestPriceSinceAdded)),
            _MetricRow(label: '보유 후 최고가', value: formatPrice(item.highestPriceSinceOwned)),
            _MetricRow(
              label: '상승 알림 기준가',
              value: formatPrice(item.lastRiseAlertReferencePrice),
            ),
            _MetricRow(
              label: '하락 알림 기준가',
              value: formatPrice(item.lastDropAlertReferencePrice),
            ),
          ],
        ),
      ],
    );
  }
}

class _AnalysisTab extends StatelessWidget {
  const _AnalysisTab({
    required this.title,
    required this.loading,
    required this.showError,
    required this.sections,
  });

  final String title;
  final bool loading;
  final bool showError;
  final List<StockAnalysisSection?> sections;

  @override
  Widget build(BuildContext context) {
    if (loading) {
      return _LoadingSectionCard(title: title);
    }

    if (showError) {
      return _SectionCard(
        title: title,
        children: const [
          Text(
            '데이터를 불러오지 못했습니다.',
            style: TextStyle(color: Colors.grey),
          ),
        ],
      );
    }

    return Column(
      children: sections
          .map((section) => _AnalysisSectionCard(section: section))
          .expand((widget) => [widget, const SizedBox(height: 12)])
          .toList()
        ..removeLast(),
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
          width: 140,
          child: Text(
            label,
            style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                  fontWeight: FontWeight.w600,
                  color: const Color(0xFF344054),
                ),
          ),
        ),
        Expanded(
          child: Text(
            value,
            style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                  color: const Color(0xFF475467),
                ),
          ),
        ),
      ],
    );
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
      width: double.infinity,
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(24),
        boxShadow: const [
          BoxShadow(
            blurRadius: 22,
            color: Color(0x120F172A),
            offset: Offset(0, 8),
          ),
        ],
        border: Border.all(color: const Color(0xFFE4E7EC)),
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

class _LoadingSectionCard extends StatelessWidget {
  const _LoadingSectionCard({required this.title});

  final String title;

  @override
  Widget build(BuildContext context) {
    return _SectionCard(
      title: title,
      children: const [
        SizedBox(
          height: 120,
          child: Center(child: CircularProgressIndicator(strokeWidth: 2)),
        ),
      ],
    );
  }
}

class _AnalysisSectionCard extends StatelessWidget {
  const _AnalysisSectionCard({required this.section});

  final StockAnalysisSection? section;

  @override
  Widget build(BuildContext context) {
    final analysisSection = section;
    if (analysisSection == null) {
      return Container(
        width: double.infinity,
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(20),
          border: Border.all(color: const Color(0xFFE5E7EB)),
        ),
        child: const Text(
          '연동된 데이터가 없습니다.',
          style: TextStyle(color: Colors.grey),
        ),
      );
    }

    final rows = analysisSection.rows.take(3).toList();

    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: const Color(0xFFE5E7EB)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(
                child: Text(
                  analysisSection.title,
                  style: const TextStyle(
                    fontSize: 15,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
              Text(
                '${analysisSection.rows.length}개 행',
                style: const TextStyle(
                  color: Colors.grey,
                  fontSize: 12,
                ),
              ),
            ],
          ),
          const SizedBox(height: 6),
          if (analysisSection.latestDate != null) ...[
            Text(
              '최신 기준일 ${formatCompactDate(analysisSection.latestDate)}',
              style: const TextStyle(
                color: Colors.grey,
                fontSize: 12,
              ),
            ),
            const SizedBox(height: 8),
          ],
          Text(
            formatAnalysisSummary(analysisSection.title, analysisSection.summary),
            style: const TextStyle(
              color: Colors.black87,
              height: 1.4,
            ),
          ),
          if (rows.isNotEmpty) ...[
            const SizedBox(height: 12),
            ...rows.map(
              (row) => Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: _AnalysisRowTile(row: row),
              ),
            ),
          ] else ...[
            const SizedBox(height: 12),
            _AnalysisRowTile(
              row: StockAnalysisRow(
                date: analysisSection.latestDate,
                metrics: const [],
                raw: const {},
              ),
              fallbackText: analysisSection.summary,
            ),
          ],
        ],
      ),
    );
  }
}

class _AnalysisRowTile extends StatelessWidget {
  const _AnalysisRowTile({
    required this.row,
    this.fallbackText,
  });

  final StockAnalysisRow row;
  final String? fallbackText;

  @override
  Widget build(BuildContext context) {
    final dateText = row.date == null ? '날짜 정보 없음' : formatCompactDate(row.date);
    final metrics = row.metrics;

    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: const Color(0xFFF8FAFC),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: const Color(0xFFE5E7EB)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(
                child: Text(
                  dateText,
                  style: const TextStyle(
                    fontWeight: FontWeight.w700,
                    fontSize: 13,
                    color: Color(0xFF111827),
                  ),
                ),
              ),
              if (metrics.isNotEmpty)
                Text(
                  '${metrics.length}개 항목',
                  style: const TextStyle(
                    color: Colors.grey,
                    fontSize: 12,
                  ),
                ),
            ],
          ),
          const SizedBox(height: 8),
          if (metrics.isEmpty) ...[
            Text(
              fallbackText ?? '세부 항목이 없습니다.',
              style: const TextStyle(
                color: Color(0xFF374151),
                height: 1.4,
              ),
            ),
          ] else ...[
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: metrics
                  .map(
                    (metric) => Chip(
                      visualDensity: VisualDensity.compact,
                      materialTapTargetSize: MaterialTapTargetSize.shrinkWrap,
                      label: Text(
                        '${metric.label} ${formatAnalysisMetricValue(metric.value)}',
                      ),
                    ),
                  )
                  .toList(),
            ),
          ],
        ],
      ),
    );
  }
}
