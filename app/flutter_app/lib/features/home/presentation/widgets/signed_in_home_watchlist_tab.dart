import 'package:flutter/material.dart';

import '../../../../core/models/watchlist_item_view_data.dart';
import '../../../bootstrap/presentation/bootstrap_status_scaffold.dart';
import '../../../watchlist/presentation/widgets/watchlist_section.dart';

class SignedInHomeWatchlistTab extends StatelessWidget {
  const SignedInHomeWatchlistTab({
    super.key,
    required this.watchlistFuture,
    required this.onRefresh,
    required this.onAdd,
    required this.onOpenItemDetail,
    required this.onDelete,
  });

  final Future<List<WatchlistItemViewData>> watchlistFuture;
  final Future<void> Function() onRefresh;
  final Future<void> Function(List<WatchlistItemViewData> watchlist) onAdd;
  final Future<void> Function(WatchlistItemViewData item) onOpenItemDetail;
  final Future<void> Function(String stockSymbol) onDelete;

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
              title: '백엔드 연결 확인 필요',
              description: '로그인은 성공했지만 관심종목 목록을 불러오는 중 오류가 발생했습니다.',
              detail: snapshot.error.toString(),
              accentColor: const Color(0xFF8C3124),
              embedInScaffold: false,
              actionLabel: '다시 시도',
              onAction: onRefresh,
            ),
          );
        }

        final watchlist = snapshot.data;
        if (watchlist == null) {
          return const SizedBox.shrink();
        }

        return RefreshIndicator(
          onRefresh: onRefresh,
          child: ListView(
            padding: EdgeInsets.fromLTRB(24, 24, 24, 24 + bottomSafeArea),
            children: [
              Text(
                '내 관심종목',
                style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                      fontWeight: FontWeight.w700,
                    ),
              ),
              const SizedBox(height: 8),
              Text(
                '현재가는 서버가 주기적으로 갱신한 최근 스냅샷을 기준으로 보여줍니다.',
                style: Theme.of(context).textTheme.bodyLarge?.copyWith(
                      color: const Color(0xFF4A5A56),
                    ),
              ),
              const SizedBox(height: 20),
              _WatchlistAddEntryCard(
                onTap: () => onAdd(watchlist),
              ),
              const SizedBox(height: 16),
              WatchlistSection(
                items: watchlist,
                onTapItem: onOpenItemDetail,
                onDelete: (stockSymbol) async {
                  await onDelete(stockSymbol);
                },
              ),
            ],
          ),
        );
      },
    );
  }
}

class _WatchlistAddEntryCard extends StatelessWidget {
  const _WatchlistAddEntryCard({required this.onTap});

  final Future<void> Function() onTap;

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
              '관심종목 추가',
              style: Theme.of(context).textTheme.titleLarge?.copyWith(
                    fontWeight: FontWeight.w700,
                  ),
            ),
            const SizedBox(height: 10),
            Text(
              '별도 검색 화면에서 종목을 찾고 선택하면 종목코드와 종목명이 자동으로 채워집니다.',
              style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                    color: const Color(0xFF4F5E5B),
                  ),
            ),
            const SizedBox(height: 16),
            SizedBox(
              width: double.infinity,
              child: OutlinedButton.icon(
                onPressed: onTap,
                icon: const Icon(Icons.search_rounded),
                label: const Text('종목 검색해서 추가하기'),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
