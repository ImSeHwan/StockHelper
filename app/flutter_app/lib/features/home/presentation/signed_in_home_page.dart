import 'dart:async';

import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/material.dart';

import '../../../core/models/watchlist_item_view_data.dart';
import '../../../core/models/stock_news_article.dart';
import '../../../core/models/watchlist_upsert_request.dart';
import '../../../core/services/backend_gateway.dart';
import '../../../core/services/push_token_service.dart';
import '../../bootstrap/presentation/bootstrap_status_scaffold.dart';
import '../../news/presentation/pages/news_article_detail_page.dart';
import '../../watchlist/presentation/pages/stock_detail_page.dart';
import '../../watchlist/presentation/pages/stock_search_page.dart';
import '../../watchlist/presentation/widgets/watchlist_section.dart';
import 'widgets/alert_settings_card.dart';
import 'widgets/info_card.dart';

class SignedInHomePage extends StatefulWidget {
  const SignedInHomePage({super.key, required this.user});

  final User user;

  @override
  State<SignedInHomePage> createState() => _SignedInHomePageState();
}

class _SignedInHomePageState extends State<SignedInHomePage> {
  final BackendGateway _backendGateway = BackendGateway();
  final PushTokenService _pushTokenService = PushTokenService();
  int _selectedIndex = 0;
  late Future<List<WatchlistItemViewData>> _watchlistFuture =
      _backendGateway.listCurrentUserWatchlistWithQuotes();
  late Future<Map<String, dynamic>> _alertSettingsFuture =
      _backendGateway.getCurrentUserAlertSettings();
  String? _selectedNewsStockSymbol;
  Future<StockNewsPayload>? _newsFuture;
  Map<String, dynamic>? _alertSettings;
  String? _alertSettingsErrorText;
  bool _isSavingAlertSettings = false;
  bool _showAdvancedProfileInfo = false;

  @override
  void initState() {
    super.initState();
    unawaited(_backendGateway.ensureCurrentUserProfile());
    unawaited(_pushTokenService.registerCurrentDeviceToken());
  }

  Future<void> _refresh() async {
    _refreshWatchlist();
    _refreshAlertSettings();
    await Future.wait([
      _watchlistFuture,
      _alertSettingsFuture,
    ]);
  }

  Future<void> _refreshWatchlist() async {
    setState(() {
      _watchlistFuture = _backendGateway.listCurrentUserWatchlistWithQuotes();
    });

    await _watchlistFuture;
  }

  Future<void> _refreshAlertSettings() async {
    setState(() {
      _alertSettingsFuture = _backendGateway.getCurrentUserAlertSettings();
      _alertSettingsErrorText = null;
    });

    await _alertSettingsFuture;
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

    try {
      await _backendGateway.upsertWatchlistItem(request);
    } catch (error) {
      if (!mounted) {
        return;
      }

      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('관심종목 저장에 실패했어요: $error'),
        ),
      );
      return;
    }

    final optimisticItem = WatchlistItemViewData(
      stockSymbol: request.stockSymbol,
      stockName: request.stockName,
      market: 'domestic',
      averagePurchasePrice: request.averagePurchasePrice,
      notificationsEnabled: true,
      currentPrice: null,
      currentPriceAsOf: null,
      currentDayHighPrice: null,
      currentDayLowPrice: null,
      per: null,
      pbr: null,
      marketCap: null,
      volume: null,
      addedAt: null,
      lowestPriceSinceAdded: null,
      highestPriceSinceOwned: null,
      lastRiseAlertReferencePrice: null,
      lastDropAlertReferencePrice: null,
    );

    if (!mounted) {
      return;
    }

    setState(() {
      _watchlistFuture = Future.value([
        ...watchlist.where((item) => item.stockSymbol != request.stockSymbol),
        optimisticItem,
      ]);
    });

    try {
      await _refreshWatchlist();
    } catch (error) {
      if (!mounted) {
        return;
      }

      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('저장은 되었지만 목록을 다시 불러오지 못했어요: $error'),
        ),
      );
    }
  }

  Future<void> _openWatchlistItemDetail(WatchlistItemViewData item) async {
    await Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => StockDetailPage(
          item: item,
          backendGateway: _backendGateway,
          onChanged: _refresh,
        ),
      ),
    );
  }

  Future<void> _openAlertSettingsEditor() async {
    final currentSettings = _alertSettings;
    if (currentSettings == null) {
      return;
    }

    final result = await showModalBottomSheet<AlertSettingsFormResult>(
      context: context,
      isScrollControlled: true,
      builder: (context) => AlertSettingsFormSheet(initialSettings: currentSettings),
    );

    if (result == null || !mounted) {
      return;
    }

    setState(() {
      _isSavingAlertSettings = true;
      _alertSettingsErrorText = null;
    });

    try {
      final updated = await _backendGateway.updateCurrentUserAlertSettings(
        riseThresholdPercent: result.riseThresholdPercent,
        dropThresholdPercent: result.dropThresholdPercent,
        notificationsEnabled: result.notificationsEnabled,
      );

      if (!mounted) {
        return;
      }

      setState(() {
        _alertSettings = updated;
      });
    } catch (error) {
      if (!mounted) {
        return;
      }

      setState(() {
        _alertSettingsErrorText = error.toString();
      });
    } finally {
      if (mounted) {
        setState(() {
          _isSavingAlertSettings = false;
        });
      }
    }
  }

  void _selectNewsStock(WatchlistItemViewData item) {
    setState(() {
      _selectedNewsStockSymbol = item.stockSymbol;
      _newsFuture = _backendGateway.getStockNews(
        stockSymbol: item.stockSymbol,
        stockName: item.stockName,
        market: item.market,
      );
    });
  }

  void _ensureNewsSelection(List<WatchlistItemViewData> watchlist) {
    if (watchlist.isEmpty) {
      return;
    }

    final existing = watchlist.where((item) => item.stockSymbol == _selectedNewsStockSymbol);
    if (_selectedNewsStockSymbol != null && existing.isNotEmpty) {
      return;
    }

    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted || watchlist.isEmpty) {
        return;
      }

      _selectNewsStock(watchlist.first);
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text(_titleForIndex(_selectedIndex)),
        actions: _buildAppBarActions(),
      ),
      body: IndexedStack(
        index: _selectedIndex,
        children: [
          _buildWatchlistTab(),
          _buildNewsTab(),
          _buildSettingsTab(),
        ],
      ),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _selectedIndex,
        onDestinationSelected: (index) {
          setState(() {
            _selectedIndex = index;
          });
        },
        destinations: const [
          NavigationDestination(
            icon: Icon(Icons.show_chart_rounded),
            label: '관심종목',
          ),
          NavigationDestination(
            icon: Icon(Icons.article_outlined),
            label: '뉴스',
          ),
          NavigationDestination(
            icon: Icon(Icons.tune_rounded),
            label: '설정',
          ),
        ],
      ),
    );
  }

  List<Widget> _buildAppBarActions() {
    switch (_selectedIndex) {
      case 0:
        return [
          IconButton(
            tooltip: '새로고침',
            onPressed: _refresh,
            icon: const Icon(Icons.refresh_rounded),
          ),
        ];
      case 2:
        return [
          IconButton(
            tooltip: '로그아웃',
            onPressed: _signOut,
            icon: const Icon(Icons.logout_rounded),
          ),
        ];
      default:
        return const [];
    }
  }

  String _titleForIndex(int index) {
    switch (index) {
      case 0:
        return '관심종목';
      case 1:
        return '뉴스';
      case 2:
        return '설정';
      default:
        return '종목레이더';
    }
  }

  Widget _buildWatchlistTab() {
    final bottomSafeArea = MediaQuery.paddingOf(context).bottom;

    return FutureBuilder<List<WatchlistItemViewData>>(
      future: _watchlistFuture,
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
            ),
          );
        }

        final watchlist = snapshot.data;
        if (watchlist == null) {
          return const SizedBox.shrink();
        }

        return RefreshIndicator(
          onRefresh: _refresh,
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
                onTap: () => _openStockSearchPage(watchlist),
              ),
              const SizedBox(height: 16),
              WatchlistSection(
                items: watchlist,
                onTapItem: _openWatchlistItemDetail,
                onDelete: (stockSymbol) async {
                  await _backendGateway.deleteWatchlistItem(stockSymbol);
                  await _refreshWatchlist();
                },
              ),
            ],
          ),
        );
      },
    );
  }

  Widget _buildNewsTab() {
    final bottomSafeArea = MediaQuery.paddingOf(context).bottom;
    return FutureBuilder<List<WatchlistItemViewData>>(
      future: _watchlistFuture,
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

        _ensureNewsSelection(watchlist);
        final selectedItem = watchlist
            .where((item) => item.stockSymbol == _selectedNewsStockSymbol)
            .cast<WatchlistItemViewData?>()
            .firstWhere(
              (item) => item != null,
              orElse: () => watchlist.first,
            );

        return RefreshIndicator(
          onRefresh: () async {
            await _refreshWatchlist();
            if (selectedItem != null) {
              _selectNewsStock(selectedItem);
            }
          },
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
                        onSelected: (_) => _selectNewsStock(item),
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
                future: _newsFuture,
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

  Widget _buildSettingsTab() {
    final bottomSafeArea = MediaQuery.paddingOf(context).bottom;

    return RefreshIndicator(
      onRefresh: _refresh,
      child: ListView(
        padding: EdgeInsets.fromLTRB(24, 24, 24, 24 + bottomSafeArea),
        children: [
          Text(
            '내 설정',
            style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                  fontWeight: FontWeight.w700,
                ),
          ),
          const SizedBox(height: 8),
          Text(
            '알림 기준과 계정 정보를 이곳에서 관리합니다.',
            style: Theme.of(context).textTheme.bodyLarge?.copyWith(
                  color: const Color(0xFF4A5A56),
                ),
          ),
          const SizedBox(height: 24),
          InfoCard(
            title: '사용자 프로필',
            description: '자동 로그인 시에는 Firebase Auth에 있는 사용자 정보를 바로 표시합니다.',
            content: _buildProfileContent(),
            accentColor: const Color(0xFF156F63),
          ),
          const SizedBox(height: 8),
          Align(
            alignment: Alignment.centerLeft,
            child: TextButton.icon(
              onPressed: () {
                setState(() {
                  _showAdvancedProfileInfo = !_showAdvancedProfileInfo;
                });
              },
              icon: Icon(
                _showAdvancedProfileInfo
                    ? Icons.keyboard_arrow_up_rounded
                    : Icons.keyboard_arrow_down_rounded,
              ),
              label: Text(_showAdvancedProfileInfo ? '고급 정보 숨기기' : '고급 정보 보기'),
            ),
          ),
          const SizedBox(height: 16),
          FutureBuilder<Map<String, dynamic>>(
            future: _alertSettingsFuture,
            builder: (context, alertSnapshot) {
              if (alertSnapshot.connectionState == ConnectionState.done &&
                  alertSnapshot.hasData &&
                  _alertSettings == null) {
                _alertSettings = alertSnapshot.data;
              }

              return AlertSettingsCard(
                settings: _alertSettings ?? alertSnapshot.data,
                isLoading: alertSnapshot.connectionState == ConnectionState.waiting &&
                    _alertSettings == null,
                isSaving: _isSavingAlertSettings,
                errorText: _alertSettingsErrorText ??
                    (alertSnapshot.hasError ? alertSnapshot.error.toString() : null),
                onEdit: _openAlertSettingsEditor,
              );
            },
          ),
        ],
      ),
    );
  }

  Map<String, dynamic> _buildProfileContent() {
    final content = <String, dynamic>{
      'email': widget.user.email ?? 'null',
    };

    if (_showAdvancedProfileInfo) {
      content['uid'] = widget.user.uid;
    }

    return content;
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
