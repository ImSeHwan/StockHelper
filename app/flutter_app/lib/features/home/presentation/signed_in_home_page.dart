import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/material.dart';

import '../../../core/models/bootstrap_result.dart';
import '../../../core/models/watchlist_item_view_data.dart';
import '../../../core/models/watchlist_upsert_request.dart';
import '../../../core/services/backend_gateway.dart';
import '../../bootstrap/presentation/bootstrap_status_scaffold.dart';
import '../../watchlist/presentation/pages/stock_search_page.dart';
import '../../watchlist/presentation/widgets/watchlist_section.dart';
import 'widgets/info_card.dart';
import 'widgets/next_step_card.dart';

class SignedInHomePage extends StatefulWidget {
  const SignedInHomePage({super.key, required this.user});

  final User user;

  @override
  State<SignedInHomePage> createState() => _SignedInHomePageState();
}

class _SignedInHomePageState extends State<SignedInHomePage> {
  final BackendGateway _backendGateway = BackendGateway();
  late Future<BootstrapResult> _bootstrapFuture = _backendGateway.bootstrap();

  Future<void> _refresh() async {
    setState(() {
      _bootstrapFuture = _backendGateway.bootstrap();
    });
    await _bootstrapFuture;
  }

  Future<void> _signOut() {
    return FirebaseAuth.instance.signOut();
  }

  Future<void> _openStockSearchPage(List<WatchlistItemViewData> watchlist) async {
    final existingStockSymbols =
        watchlist.map((item) => item.stockSymbol).toSet();
    final request = await Navigator.of(context).push(
      MaterialPageRoute<WatchlistUpsertRequest>(
        builder: (_) => StockSearchPage(
          existingStockSymbols: existingStockSymbols,
        ),
      ),
    );

    if (request == null) {
      return;
    }

    await _backendGateway.upsertWatchlistItem(request);
    await _refresh();
  }

  @override
  Widget build(BuildContext context) {
    final bottomSafeArea = MediaQuery.paddingOf(context).bottom;

    return Scaffold(
      appBar: AppBar(
        title: const Text('종목레이더'),
        actions: [
          IconButton(
            tooltip: '새로고침',
            onPressed: _refresh,
            icon: const Icon(Icons.refresh_rounded),
          ),
          IconButton(
            tooltip: '로그아웃',
            onPressed: _signOut,
            icon: const Icon(Icons.logout_rounded),
          ),
        ],
      ),
      body: FutureBuilder<BootstrapResult>(
        future: _bootstrapFuture,
        builder: (context, snapshot) {
          if (snapshot.connectionState == ConnectionState.waiting) {
            return const Center(child: CircularProgressIndicator());
          }

          if (snapshot.hasError) {
            return Padding(
              padding: const EdgeInsets.all(24),
              child: BootstrapStatusScaffold(
                title: '백엔드 연결 확인 필요',
                description:
                    '로그인은 성공했지만 callable 함수 연결에서 오류가 발생했습니다.',
                detail: snapshot.error.toString(),
                accentColor: const Color(0xFF8C3124),
              ),
            );
          }

          final data = snapshot.data;
          if (data == null) {
            return const SizedBox.shrink();
          }

          return RefreshIndicator(
            onRefresh: _refresh,
            child: ListView(
              padding: EdgeInsets.fromLTRB(24, 24, 24, 24 + bottomSafeArea),
              children: [
                Text(
                  '로그인 연결 성공',
                  style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                        fontWeight: FontWeight.w700,
                      ),
                ),
                const SizedBox(height: 8),
                Text(
                  widget.user.email ?? widget.user.uid,
                  style: Theme.of(context).textTheme.bodyLarge,
                ),
                const SizedBox(height: 24),
                InfoCard(
                  title: '사용자 프로필',
                  description: 'Firebase Auth 사용자와 Firestore 프로필 문서 동기화 결과입니다.',
                  content: data.profile,
                  accentColor: const Color(0xFF156F63),
                ),
                const SizedBox(height: 16),
                InfoCard(
                  title: '알림 설정',
                  description:
                      '로그인 후 기본 알림 설정 문서를 자동으로 생성하거나 기존 값을 읽어옵니다.',
                  content: data.alertSettings,
                  accentColor: const Color(0xFF5F7C28),
                ),
                const SizedBox(height: 16),
                _WatchlistAddEntryCard(
                  onTap: () => _openStockSearchPage(data.watchlist),
                ),
                const SizedBox(height: 16),
                WatchlistSection(
                  items: data.watchlist,
                  onDelete: (stockSymbol) async {
                    await _backendGateway.deleteWatchlistItem(stockSymbol);
                    await _refresh();
                  },
                ),
                const SizedBox(height: 16),
                NextStepCard(onSignOut: _signOut),
              ],
            ),
          );
        },
      ),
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
