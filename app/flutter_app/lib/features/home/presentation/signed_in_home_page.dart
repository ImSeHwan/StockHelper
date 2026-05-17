import 'dart:async';

import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/material.dart';

import '../../../core/models/stock_news_article.dart';
import '../../../core/models/stock_recommendation.dart';
import '../../../core/models/watchlist_item_view_data.dart';
import '../../../core/models/watchlist_upsert_request.dart';
import '../../../core/services/backend_gateway.dart';
import '../../../core/services/push_token_service.dart';
import 'widgets/alert_settings_card.dart';
import '../../watchlist/presentation/pages/stock_detail_page.dart';
import '../../watchlist/presentation/pages/stock_search_page.dart';
import 'widgets/signed_in_home_news_tab.dart';
import 'widgets/signed_in_home_recommendations_tab.dart';
import 'widgets/signed_in_home_settings_tab.dart';
import 'widgets/signed_in_home_watchlist_tab.dart';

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
  late Future<StockRecommendationSnapshot> _recommendationsFuture =
      _backendGateway.getCurrentStockRecommendations();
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
    _refreshRecommendations();
    await Future.wait([
      _watchlistFuture,
      _alertSettingsFuture,
      _recommendationsFuture,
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

  Future<void> _refreshRecommendations() async {
    setState(() {
      _recommendationsFuture = _backendGateway.getCurrentStockRecommendations();
    });

    await _recommendationsFuture;
  }

  Future<void> _refreshNewsTab(WatchlistItemViewData? selectedItem) async {
    await _refreshWatchlist();
    if (selectedItem != null) {
      _selectNewsStock(selectedItem);
    }
  }

  void _onAlertSettingsLoaded(Map<String, dynamic>? settings) {
    if (!mounted || settings == null) {
      return;
    }

    setState(() {
      _alertSettings = settings;
    });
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

  Future<void> _openRecommendationDetail(StockRecommendationItem item) async {
    await _openWatchlistItemDetail(
      WatchlistItemViewData(
        stockSymbol: item.stockSymbol,
        stockName: item.stockName,
        market: item.market,
        averagePurchasePrice: null,
        notificationsEnabled: false,
        currentPrice: item.currentPrice,
        currentPriceAsOf: item.updatedAt,
        currentDayHighPrice: null,
        currentDayLowPrice: null,
        per: null,
        pbr: null,
        marketCap: item.marketCap,
        volume: null,
        addedAt: null,
        lowestPriceSinceAdded: null,
        highestPriceSinceOwned: null,
        lastRiseAlertReferencePrice: null,
        lastDropAlertReferencePrice: null,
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
          SignedInHomeWatchlistTab(
            watchlistFuture: _watchlistFuture,
            onRefresh: _refresh,
            onAdd: _openStockSearchPage,
            onOpenItemDetail: _openWatchlistItemDetail,
            onDelete: (stockSymbol) async {
              await _backendGateway.deleteWatchlistItem(stockSymbol);
              await _refreshWatchlist();
            },
          ),
          SignedInHomeRecommendationsTab(
            recommendationsFuture: _recommendationsFuture,
            onRefresh: _refreshRecommendations,
            onOpenDetail: _openRecommendationDetail,
          ),
          SignedInHomeNewsTab(
            watchlistFuture: _watchlistFuture,
            selectedNewsStockSymbol: _selectedNewsStockSymbol,
            newsFuture: _newsFuture,
            onRefresh: _refreshNewsTab,
            onSelectNewsStock: _selectNewsStock,
          ),
          SignedInHomeSettingsTab(
            user: widget.user,
            showAdvancedProfileInfo: _showAdvancedProfileInfo,
            onToggleAdvancedProfileInfo: () {
              setState(() {
                _showAdvancedProfileInfo = !_showAdvancedProfileInfo;
              });
            },
            onRefresh: _refresh,
            alertSettingsFuture: _alertSettingsFuture,
            cachedAlertSettings: _alertSettings,
            alertSettingsErrorText: _alertSettingsErrorText,
            isSavingAlertSettings: _isSavingAlertSettings,
            onEditAlertSettings: _openAlertSettingsEditor,
            onAlertSettingsLoaded: _onAlertSettingsLoaded,
          ),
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
            icon: Icon(Icons.workspace_premium_rounded),
            label: '추천',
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
      case 1:
        return [
          IconButton(
            tooltip: '새로고침',
            onPressed: _refresh,
            icon: const Icon(Icons.refresh_rounded),
          ),
        ];
      case 2:
        return const [];
      case 3:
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
        return '추천';
      case 2:
        return '뉴스';
      case 3:
        return '설정';
      default:
        return '종목레이더';
    }
  }
}
