import 'package:flutter/material.dart';

import '../../../../core/models/stock_news_article.dart';
import '../../../../core/models/watchlist_item_view_data.dart';
import '../../../bootstrap/presentation/bootstrap_status_scaffold.dart';
import '../../../news/presentation/pages/news_article_detail_page.dart';

class SignedInHomeNewsTab extends StatelessWidget {
  const SignedInHomeNewsTab({
    super.key,
    required this.watchlistFuture,
    required this.selectedNewsStockSymbol,
    required this.newsFuture,
    required this.onRefresh,
    required this.onSelectNewsStock,
  });

  final Future<List<WatchlistItemViewData>> watchlistFuture;
  final String? selectedNewsStockSymbol;
  final Future<StockNewsPayload>? newsFuture;
  final Future<void> Function(WatchlistItemViewData? selectedItem) onRefresh;
  final ValueChanged<WatchlistItemViewData> onSelectNewsStock;

  @override
  Widget build(BuildContext context) {
    final bottomSafeArea = MediaQuery.paddingOf(context).bottom;
    return FutureBuilder<List<WatchlistItemViewData>>(
      future: watchlistFuture,
      builder: (context, snapshot) {
        if (snapshot.connectionState == ConnectionState.waiting) {
          return const Center(child: CircularProgressIndicator());
        }

        if (snapshot.hasError) {
          return Padding(
            padding: const EdgeInsets.all(24),
            child: BootstrapStatusScaffold(
              title: '뉴스를 불러올 준비가 필요합니다',
              description: '관심종목 목록을 먼저 불러와야 뉴스 탭을 구성할 수 있습니다.',
              detail: snapshot.error.toString(),
              accentColor: const Color(0xFF8C3124),
              embedInScaffold: false,
              actionLabel: '다시 시도',
              onAction: () => onRefresh(null),
            ),
          );
        }

        final watchlist = snapshot.data ?? const <WatchlistItemViewData>[];
        if (watchlist.isEmpty) {
          return ListView(
            padding: EdgeInsets.fromLTRB(24, 24, 24, 24 + bottomSafeArea),
            children: [
              Text(
                '관심종목 뉴스',
                style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                      fontWeight: FontWeight.w700,
                    ),
              ),
              const SizedBox(height: 8),
              Text(
                '뉴스를 보려면 먼저 관심종목을 추가해주세요.',
                style: Theme.of(context).textTheme.bodyLarge?.copyWith(
                      color: const Color(0xFF4A5A56),
                    ),
              ),
            ],
          );
        }

        final selectedItem = watchlist
            .where((item) => item.stockSymbol == selectedNewsStockSymbol)
            .cast<WatchlistItemViewData?>()
            .firstWhere(
              (item) => item != null,
              orElse: () => watchlist.first,
            );

        if (selectedNewsStockSymbol == null ||
            watchlist.every((item) => item.stockSymbol != selectedNewsStockSymbol)) {
          WidgetsBinding.instance.addPostFrameCallback((_) {
            if (!context.mounted) {
              return;
            }

            onSelectNewsStock(watchlist.first);
          });
        }

        return RefreshIndicator(
          onRefresh: () => onRefresh(selectedItem),
          child: ListView(
            padding: EdgeInsets.fromLTRB(24, 24, 24, 24 + bottomSafeArea),
            children: [
              Text(
                '관심종목 뉴스',
                style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                      fontWeight: FontWeight.w700,
                    ),
              ),
              const SizedBox(height: 8),
              Text(
                '관심종목을 선택하면 최신 기사 목록을 보여줍니다.',
                style: Theme.of(context).textTheme.bodyLarge?.copyWith(
                      color: const Color(0xFF4A5A56),
                    ),
              ),
              const SizedBox(height: 20),
              SingleChildScrollView(
                scrollDirection: Axis.horizontal,
                child: Row(
                  children: watchlist.map((item) {
                    final selected = item.stockSymbol == selectedItem?.stockSymbol;
                    return Padding(
                      padding: const EdgeInsets.only(right: 10),
                      child: ChoiceChip(
                        label: Text(item.stockName),
                        selected: selected,
                        onSelected: (_) => onSelectNewsStock(item),
                      ),
                    );
                  }).toList(),
                ),
              ),
              const SizedBox(height: 16),
              if (selectedItem != null)
                _SelectedNewsStockCard(item: selectedItem),
              const SizedBox(height: 16),
              FutureBuilder<StockNewsPayload>(
                future: newsFuture,
                builder: (context, newsSnapshot) {
                  if (newsSnapshot.connectionState == ConnectionState.waiting) {
                    return const Padding(
                      padding: EdgeInsets.symmetric(vertical: 40),
                      child: Center(child: CircularProgressIndicator()),
                    );
                  }

                  if (newsSnapshot.hasError) {
                    return BootstrapStatusScaffold(
                      title: '뉴스 로드 실패',
                      description: '선택한 종목의 최신 뉴스를 불러오지 못했습니다.',
                      detail: newsSnapshot.error.toString(),
                      accentColor: const Color(0xFF8C3124),
                      embedInScaffold: false,
                      actionLabel: '다시 시도',
                      onAction: selectedItem == null ? null : () => onRefresh(selectedItem),
                    );
                  }

                  final payload = newsSnapshot.data;
                  if (payload == null || payload.articles.isEmpty) {
                    return _EmptyNewsCard(
                      stockName: selectedItem?.stockName ?? '선택한 종목',
                    );
                  }

                  return _NewsListCard(payload: payload);
                },
              ),
            ],
          ),
        );
      },
    );
  }
}

class _SelectedNewsStockCard extends StatelessWidget {
  const _SelectedNewsStockCard({
    required this.item,
  });

  final WatchlistItemViewData item;

  @override
  Widget build(BuildContext context) {
    return DecoratedBox(
      decoration: BoxDecoration(
        color: const Color(0xFFE7F3EE),
        borderRadius: BorderRadius.circular(20),
      ),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              item.stockName,
              style: Theme.of(context).textTheme.titleMedium?.copyWith(
                    fontWeight: FontWeight.w700,
                  ),
            ),
            const SizedBox(height: 4),
            Text(
              '${item.stockSymbol} · ${item.market}',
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

class _EmptyNewsCard extends StatelessWidget {
  const _EmptyNewsCard({
    required this.stockName,
  });

  final String stockName;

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
        child: Text(
          '$stockName 관련 뉴스가 아직 없습니다.',
          style: Theme.of(context).textTheme.bodyLarge,
        ),
      ),
    );
  }
}

class _NewsListCard extends StatelessWidget {
  const _NewsListCard({
    required this.payload,
  });

  final StockNewsPayload payload;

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
            Row(
              children: [
                Expanded(
                  child: Text(
                    '${payload.stockName} 뉴스',
                    style: Theme.of(context).textTheme.titleLarge?.copyWith(
                          fontWeight: FontWeight.w700,
                        ),
                  ),
                ),
                Text(
                  payload.cacheHit ? '캐시' : '실조회',
                  style: Theme.of(context).textTheme.bodySmall?.copyWith(
                        color: const Color(0xFF4F5E5B),
                      ),
                ),
              ],
            ),
            if (payload.fetchedAt != null) ...[
              const SizedBox(height: 6),
              Text(
                '업데이트 ${_formatDateTime(payload.fetchedAt!)}',
                style: Theme.of(context).textTheme.bodySmall?.copyWith(
                      color: const Color(0xFF4F5E5B),
                    ),
              ),
            ],
            const SizedBox(height: 16),
            ...payload.articles.map(
              (article) => Padding(
                padding: const EdgeInsets.only(bottom: 14),
                child: _NewsArticleTile(
                  article: article,
                  stockName: payload.stockName,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _NewsArticleTile extends StatelessWidget {
  const _NewsArticleTile({
    required this.article,
    required this.stockName,
  });

  final StockNewsArticle article;
  final String stockName;

  @override
  Widget build(BuildContext context) {
    return InkWell(
      borderRadius: BorderRadius.circular(18),
      onTap: () {
        Navigator.of(context).push(
          MaterialPageRoute<void>(
            builder: (_) => NewsArticleDetailPage(
              stockName: stockName,
              article: article,
            ),
          ),
        );
      },
      child: Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          border: Border.all(color: const Color(0xFFE1E6E4)),
          borderRadius: BorderRadius.circular(18),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              article.title,
              style: Theme.of(context).textTheme.titleMedium?.copyWith(
                    fontWeight: FontWeight.w700,
                  ),
            ),
            const SizedBox(height: 8),
            if (article.description.isNotEmpty) ...[
              Text(
                article.description,
                maxLines: 3,
                overflow: TextOverflow.ellipsis,
                style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                      color: const Color(0xFF4F5E5B),
                    ),
              ),
              const SizedBox(height: 12),
            ],
            Row(
              children: [
                Expanded(
                  child: Text(
                    article.source,
                    style: Theme.of(context).textTheme.bodySmall?.copyWith(
                          fontWeight: FontWeight.w600,
                        ),
                  ),
                ),
                if (article.publishedAt != null)
                  Text(
                    _formatDateTime(article.publishedAt!),
                    style: Theme.of(context).textTheme.bodySmall?.copyWith(
                          color: const Color(0xFF4F5E5B),
                        ),
                  ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

String _formatDateTime(DateTime value) {
  return '${value.year.toString().padLeft(4, '0')}-'
      '${value.month.toString().padLeft(2, '0')}-'
      '${value.day.toString().padLeft(2, '0')} '
      '${value.hour.toString().padLeft(2, '0')}:'
      '${value.minute.toString().padLeft(2, '0')}';
}
