import 'package:flutter/material.dart';

import '../../../../core/models/stock_analysis_snapshot.dart';
import '../../../../core/models/technical_signal.dart';
import '../../../../core/models/watchlist_item_view_data.dart';
import 'stock_detail_formatters.dart';

class StockDetailView extends StatelessWidget {
  const StockDetailView({
    super.key,
    required this.item,
    required this.analysisSnapshotFuture,
    required this.technicalSignalFuture,
    required this.isSaving,
    required this.onEdit,
    required this.onRetryAnalysis,
    required this.onRetryTechnicalSignal,
  });

  final WatchlistItemViewData item;
  final Future<StockAnalysisSnapshot> analysisSnapshotFuture;
  final Future<TechnicalSignal?> technicalSignalFuture;
  final bool isSaving;
  final Future<void> Function() onEdit;
  final Future<void> Function() onRetryAnalysis;
  final Future<void> Function() onRetryTechnicalSignal;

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
                      padding: EdgeInsets.fromLTRB(
                        20,
                        6,
                        20,
                        20 + bottomSafeArea,
                      ),
                      child: TabBarView(
                        children: [
                          _TabScrollView(
                            child: _OverviewTab(
                              item: item,
                              technicalSignalFuture: technicalSignalFuture,
                              onRetryTechnicalSignal: onRetryTechnicalSignal,
                            ),
                          ),
                          _TabScrollView(
                            child: _AnalysisTab(
                              title: '수급 동향',
                              loading:
                                  snapshot.connectionState !=
                                  ConnectionState.done,
                              showError: analysisError,
                              sections: [
                                analysis?.supplyTrend.investorTradeByStockDaily,
                                analysis
                                    ?.supplyTrend
                                    .foreignBrokerPurchaseTrend,
                              ],
                              onRetry: onRetryAnalysis,
                            ),
                          ),
                          _TabScrollView(
                            child: _AnalysisTab(
                              title: '프로그램매매',
                              loading:
                                  snapshot.connectionState !=
                                  ConnectionState.done,
                              showError: analysisError,
                              sections: [
                                analysis?.programTrade.programTradeByStock,
                                analysis?.programTrade.programTradeByStockDaily,
                              ],
                              onRetry: onRetryAnalysis,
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
        labelStyle: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700),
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
                  child: _QuickStatCard(label: entry.$1, value: entry.$2),
                ),
              )
              .toList(),
        );
      },
    );
  }
}

class _QuickStatCard extends StatelessWidget {
  const _QuickStatCard({required this.label, required this.value});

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
  const _OverviewTab({
    required this.item,
    required this.technicalSignalFuture,
    required this.onRetryTechnicalSignal,
  });

  final WatchlistItemViewData item;
  final Future<TechnicalSignal?> technicalSignalFuture;
  final Future<void> Function() onRetryTechnicalSignal;

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        FutureBuilder<TechnicalSignal?>(
          future: technicalSignalFuture,
          builder: (context, snapshot) {
            return _TechnicalSignalCard(
              signal: snapshot.data,
              loading: snapshot.connectionState != ConnectionState.done,
              showError:
                  snapshot.connectionState == ConnectionState.done &&
                  snapshot.hasError,
              onRetry: onRetryTechnicalSignal,
            );
          },
        ),
        const SizedBox(height: 14),
        _SectionCard(
          title: '시세',
          children: [
            _MetricRow(label: '현재가', value: formatPrice(item.currentPrice)),
            _MetricRow(
              label: '당일 최고가',
              value: formatPrice(item.currentDayHighPrice),
            ),
            _MetricRow(
              label: '당일 최저가',
              value: formatPrice(item.currentDayLowPrice),
            ),
            _MetricRow(
              label: '현재가 기준 시각',
              value: formatDateTime(item.currentPriceAsOf),
            ),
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
            _MetricRow(
              label: '평단가',
              value: formatPrice(item.averagePurchasePrice),
            ),
            _MetricRow(label: '관심종목 등록일', value: formatDateTime(item.addedAt)),
            _MetricRow(
              label: '기준 최저가',
              value: formatPrice(item.lowestPriceSinceAdded),
            ),
            _MetricRow(
              label: '보유 후 최고가',
              value: formatPrice(item.highestPriceSinceOwned),
            ),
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

class _TechnicalSignalCard extends StatelessWidget {
  const _TechnicalSignalCard({
    required this.signal,
    required this.loading,
    required this.showError,
    required this.onRetry,
  });

  final TechnicalSignal? signal;
  final bool loading;
  final bool showError;
  final Future<void> Function() onRetry;

  @override
  Widget build(BuildContext context) {
    if (loading) {
      return const _LoadingSectionCard(title: '기술적 분석 참고 신호');
    }

    if (showError) {
      return _SectionCard(
        title: '기술적 분석 참고 신호',
        children: [
          const Text(
            '일봉 데이터를 불러오지 못해 신호를 계산하지 못했습니다.',
            style: TextStyle(color: Color(0xFF667085), height: 1.5),
          ),
          Align(
            alignment: Alignment.centerLeft,
            child: OutlinedButton.icon(
              onPressed: onRetry,
              icon: const Icon(Icons.refresh_rounded),
              label: const Text('다시 시도'),
            ),
          ),
        ],
      );
    }

    if (signal == null) {
      return _SectionCard(
        title: '기술적 분석 참고 신호',
        children: const [
          Text(
            '최근 일봉 데이터가 60개 이상 쌓인 뒤에 참고 신호를 보여드립니다.',
            style: TextStyle(color: Color(0xFF667085), height: 1.5),
          ),
        ],
      );
    }

    final palette = _signalPalette(signal!.signal);
    final summary = _buildUserFriendlySummary(signal!);

    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        gradient: LinearGradient(
          colors: [palette.background, palette.backgroundAccent],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.circular(24),
        boxShadow: const [
          BoxShadow(
            blurRadius: 22,
            color: Color(0x120F172A),
            offset: Offset(0, 8),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(
                child: Text(
                  '기술적 분석 참고 신호',
                  style: Theme.of(context).textTheme.titleLarge?.copyWith(
                    color: Colors.white,
                    fontWeight: FontWeight.w800,
                  ),
                ),
              ),
              Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 12,
                  vertical: 8,
                ),
                decoration: BoxDecoration(
                  color: Colors.white.withValues(alpha: 0.16),
                  borderRadius: BorderRadius.circular(999),
                  border: Border.all(
                    color: Colors.white.withValues(alpha: 0.22),
                  ),
                ),
                child: Text(
                  signal!.signalLabel,
                  style: const TextStyle(
                    color: Colors.white,
                    fontSize: 13,
                    fontWeight: FontWeight.w800,
                    letterSpacing: 0.5,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          Text(
            signal!.description,
            style: Theme.of(context).textTheme.titleMedium?.copyWith(
              color: Colors.white,
              fontWeight: FontWeight.w700,
            ),
          ),
          const SizedBox(height: 8),
          Text(
            summary.overview,
            style: Theme.of(context).textTheme.bodyMedium?.copyWith(
              color: Colors.white.withValues(alpha: 0.86),
              height: 1.45,
            ),
          ),
          const SizedBox(height: 14),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              _SignalMetricChip(label: '긍정 신호', value: '${signal!.buyScore}개'),
              _SignalMetricChip(label: '주의 신호', value: '${signal!.sellScore}개'),
              _SignalMetricChip(label: '과열 정도', value: summary.heatLevel),
              _SignalMetricChip(label: '거래 분위기', value: summary.volumeMood),
            ],
          ),
          const SizedBox(height: 16),
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: Colors.white.withValues(alpha: 0.12),
              borderRadius: BorderRadius.circular(18),
              border: Border.all(color: Colors.white.withValues(alpha: 0.12)),
            ),
            child: Column(
              children: [
                _SignalMetricRow(label: '추세', value: summary.trend),
                const SizedBox(height: 10),
                _SignalMetricRow(label: '가격 흐름', value: summary.momentum),
                const SizedBox(height: 10),
                _SignalMetricRow(label: '변동 범위', value: summary.volatility),
                const SizedBox(height: 10),
                _SignalMetricRow(
                  label: '기준일',
                  value:
                      '${formatCompactDateFromDateTime(signal!.latestDate)} 일봉',
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),
          Text(
            '최근 일봉 흐름을 바탕으로 계산한 참고 신호입니다. 투자 결정은 다른 정보와 함께 신중히 판단해 주세요.',
            style: Theme.of(context).textTheme.bodySmall?.copyWith(
              color: Colors.white.withValues(alpha: 0.76),
              height: 1.45,
            ),
          ),
        ],
      ),
    );
  }
}

class _SignalMetricChip extends StatelessWidget {
  const _SignalMetricChip({required this.label, required this.value});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 9),
      decoration: BoxDecoration(
        color: Colors.white.withValues(alpha: 0.14),
        borderRadius: BorderRadius.circular(999),
        border: Border.all(color: Colors.white.withValues(alpha: 0.14)),
      ),
      child: Text(
        '$label $value',
        style: Theme.of(context).textTheme.labelLarge?.copyWith(
          color: Colors.white,
          fontWeight: FontWeight.w700,
        ),
      ),
    );
  }
}

class _SignalMetricRow extends StatelessWidget {
  const _SignalMetricRow({required this.label, required this.value});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        SizedBox(
          width: 120,
          child: Text(
            label,
            style: Theme.of(context).textTheme.bodyMedium?.copyWith(
              color: Colors.white.withValues(alpha: 0.78),
              fontWeight: FontWeight.w600,
            ),
          ),
        ),
        Expanded(
          child: Text(
            value,
            style: Theme.of(context).textTheme.bodyMedium?.copyWith(
              color: Colors.white,
              fontWeight: FontWeight.w700,
            ),
          ),
        ),
      ],
    );
  }
}

_SignalPalette _signalPalette(String signal) {
  return switch (signal) {
    'BUY' => const _SignalPalette(
      background: Color(0xFF065F46),
      backgroundAccent: Color(0xFF10B981),
    ),
    'SELL' => const _SignalPalette(
      background: Color(0xFF7F1D1D),
      backgroundAccent: Color(0xFFEF4444),
    ),
    _ => const _SignalPalette(
      background: Color(0xFF334155),
      backgroundAccent: Color(0xFF64748B),
    ),
  };
}

class _SignalPalette {
  const _SignalPalette({
    required this.background,
    required this.backgroundAccent,
  });

  final Color background;
  final Color backgroundAccent;
}

_UserFriendlySignalSummary _buildUserFriendlySummary(TechnicalSignal signal) {
  final trend = signal.ma20 >= signal.ma60
      ? '단기 흐름이 중장기 흐름보다 강한 편입니다.'
      : '단기 흐름이 중장기 흐름보다 약한 편입니다.';

  final macdGap = signal.macd - signal.signalLine;
  final momentum = switch ((macdGap, signal.signal)) {
    (final gap, _) when gap > 0 && signal.macd > 0 => '상승 흐름이 살아나고 있습니다.',
    (final gap, _) when gap > 0 && signal.macd <= 0 => '약했던 흐름이 회복을 시도하고 있습니다.',
    (final gap, _) when gap < 0 && signal.macd > 0 =>
      '상승 흐름은 있지만 힘은 다소 둔화되었습니다.',
    (final gap, _) when gap < 0 && signal.macd <= 0 => '하락 쪽 압력이 조금 더 우세합니다.',
    _ => '방향성이 아직 뚜렷하지 않습니다.',
  };

  final bandRange = signal.upperBand - signal.lowerBand;
  final bandPosition = bandRange <= 0
      ? 0.5
      : (signal.latestClose - signal.lowerBand) / bandRange;
  final volatility = switch (bandPosition) {
    <= 0.2 => '최근 가격 범위의 아래쪽에서 움직이고 있습니다.',
    < 0.4 => '최근 가격 범위의 아래쪽에서 반등을 살피는 구간입니다.',
    <= 0.6 => '최근 가격 범위의 가운데 부근에서 움직이고 있습니다.',
    < 0.8 => '최근 가격 범위의 위쪽에서 강한 편입니다.',
    _ => '최근 가격 범위의 위쪽에서 과열 여부를 살필 구간입니다.',
  };

  final heatLevel = switch (signal.rsi) {
    < 30 => '많이 눌림',
    < 45 => '다소 눌림',
    < 60 => '보통',
    < 70 => '다소 강함',
    _ => '과열 주의',
  };

  final volumeMood = switch (signal.volumeRatio) {
    >= 1.8 => '매우 활발',
    >= 1.5 => '활발',
    >= 1.0 => '보통',
    _ => '조용함',
  };

  final overview = switch (signal.signal) {
    'BUY' =>
      '추세와 가격 흐름이 개선되는 모습입니다. '
          '${signal.buyScore}개의 긍정 신호가 확인됐고, '
          '${signal.sellScore}개의 주의 신호는 함께 살펴볼 필요가 있습니다.',
    'SELL' =>
      '상승 힘이 약해지거나 되밀릴 가능성을 함께 보고 있습니다. '
          '${signal.sellScore}개의 주의 신호가 확인됐습니다.',
    _ => '좋아지는 신호와 조심할 신호가 함께 보여 방향성을 더 확인할 필요가 있습니다.',
  };

  return _UserFriendlySignalSummary(
    overview: overview,
    trend: trend,
    momentum: momentum,
    volatility: volatility,
    heatLevel: heatLevel,
    volumeMood: volumeMood,
  );
}

class _UserFriendlySignalSummary {
  const _UserFriendlySignalSummary({
    required this.overview,
    required this.trend,
    required this.momentum,
    required this.volatility,
    required this.heatLevel,
    required this.volumeMood,
  });

  final String overview;
  final String trend;
  final String momentum;
  final String volatility;
  final String heatLevel;
  final String volumeMood;
}

class _AnalysisTab extends StatelessWidget {
  const _AnalysisTab({
    required this.title,
    required this.loading,
    required this.showError,
    required this.sections,
    required this.onRetry,
  });

  final String title;
  final bool loading;
  final bool showError;
  final List<StockAnalysisSection?> sections;
  final Future<void> Function() onRetry;

  @override
  Widget build(BuildContext context) {
    if (loading) {
      return _LoadingSectionCard(title: title);
    }

    if (showError) {
      return _SectionCard(
        title: title,
        children: [
          const Text(
            '데이터를 불러오지 못했습니다. 네트워크 상태를 확인한 뒤 다시 시도해 주세요.',
            style: TextStyle(color: Colors.grey),
          ),
          Align(
            alignment: Alignment.centerLeft,
            child: OutlinedButton.icon(
              onPressed: onRetry,
              icon: const Icon(Icons.refresh_rounded),
              label: const Text('다시 시도'),
            ),
          ),
        ],
      );
    }

    return Column(
      children:
          sections
              .map((section) => _AnalysisSectionCard(section: section))
              .expand((widget) => [widget, const SizedBox(height: 12)])
              .toList()
            ..removeLast(),
    );
  }
}

class _MetricRow extends StatelessWidget {
  const _MetricRow({required this.label, required this.value});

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
            style: Theme.of(
              context,
            ).textTheme.bodyMedium?.copyWith(color: const Color(0xFF475467)),
          ),
        ),
      ],
    );
  }
}

class _SectionCard extends StatelessWidget {
  const _SectionCard({required this.title, required this.children});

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
            style: Theme.of(
              context,
            ).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.w700),
          ),
          const SizedBox(height: 14),
          ...children
              .expand((widget) => [widget, const SizedBox(height: 10)])
              .toList()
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
                style: const TextStyle(color: Colors.grey, fontSize: 12),
              ),
            ],
          ),
          const SizedBox(height: 6),
          if (analysisSection.latestDate != null) ...[
            Text(
              '최신 기준일 ${formatCompactDate(analysisSection.latestDate)}',
              style: const TextStyle(color: Colors.grey, fontSize: 12),
            ),
            const SizedBox(height: 8),
          ],
          Text(
            formatAnalysisSummary(
              analysisSection.title,
              analysisSection.summary,
            ),
            style: const TextStyle(color: Colors.black87, height: 1.4),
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
  const _AnalysisRowTile({required this.row, this.fallbackText});

  final StockAnalysisRow row;
  final String? fallbackText;

  @override
  Widget build(BuildContext context) {
    final dateText = row.date == null
        ? '날짜 정보 없음'
        : formatCompactDate(row.date);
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
                  style: const TextStyle(color: Colors.grey, fontSize: 12),
                ),
            ],
          ),
          const SizedBox(height: 8),
          if (metrics.isEmpty) ...[
            Text(
              fallbackText ?? '세부 항목이 없습니다.',
              style: const TextStyle(color: Color(0xFF374151), height: 1.4),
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
