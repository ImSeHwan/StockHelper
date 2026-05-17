import 'package:flutter/material.dart';

import '../../../../core/models/stock_analysis_snapshot.dart';
import '../../../../core/models/technical_signal.dart';
import '../../../../core/models/watchlist_item_view_data.dart';
import '../../../../core/services/backend_gateway.dart';
import '../../../../core/services/technical_analysis_service.dart';
import '../widgets/stock_detail_view.dart';
import '../widgets/watchlist_item_form_sheet.dart';

class StockDetailPage extends StatefulWidget {
  const StockDetailPage({
    super.key,
    required this.item,
    required this.backendGateway,
    this.onChanged,
  });

  final WatchlistItemViewData item;
  final BackendGateway backendGateway;
  final Future<void> Function()? onChanged;

  @override
  State<StockDetailPage> createState() => _StockDetailPageState();
}

class _StockDetailPageState extends State<StockDetailPage> {
  static const _technicalAnalysisService = TechnicalAnalysisService();

  late WatchlistItemViewData _item = widget.item;
  late Future<StockAnalysisSnapshot> _analysisSnapshotFuture;
  late Future<TechnicalSignal?> _technicalSignalFuture;
  bool _isSaving = false;

  @override
  void initState() {
    super.initState();
    _analysisSnapshotFuture = _loadAnalysisSnapshot();
    _technicalSignalFuture = _loadTechnicalSignal();
  }

  Future<StockAnalysisSnapshot> _loadAnalysisSnapshot() {
    return widget.backendGateway.getStockAnalysisSnapshot(
      stockSymbol: _item.stockSymbol,
      stockName: _item.stockName,
      market: _item.market,
    );
  }

  Future<TechnicalSignal?> _loadTechnicalSignal() async {
    final candles = await widget.backendGateway.getStockDailyCandles(
      stockSymbol: _item.stockSymbol,
      market: _item.market,
    );
    return _technicalAnalysisService.calculateSignal(candles);
  }

  WatchlistItemViewData _withAveragePurchasePrice(
    double? averagePurchasePrice,
  ) {
    return WatchlistItemViewData(
      stockSymbol: _item.stockSymbol,
      stockName: _item.stockName,
      market: _item.market,
      averagePurchasePrice: averagePurchasePrice,
      notificationsEnabled: _item.notificationsEnabled,
      currentPrice: _item.currentPrice,
      currentPriceAsOf: _item.currentPriceAsOf,
      currentDayHighPrice: _item.currentDayHighPrice,
      currentDayLowPrice: _item.currentDayLowPrice,
      per: _item.per,
      pbr: _item.pbr,
      marketCap: _item.marketCap,
      volume: _item.volume,
      addedAt: _item.addedAt,
      lowestPriceSinceAdded: _item.lowestPriceSinceAdded,
      highestPriceSinceOwned: _item.highestPriceSinceOwned,
      lastRiseAlertReferencePrice: _item.lastRiseAlertReferencePrice,
      lastDropAlertReferencePrice: _item.lastDropAlertReferencePrice,
    );
  }

  Future<void> _editWatchlistItem() async {
    final request = await showWatchlistItemFormSheet(
      context: context,
      stockSymbol: _item.stockSymbol,
      stockName: _item.stockName,
      market: _item.market,
      title: '관심종목 수정',
      submitLabel: '변경사항 저장',
      initialAveragePurchasePrice: _item.averagePurchasePrice,
    );

    if (request == null || !mounted) {
      return;
    }

    setState(() {
      _isSaving = true;
    });

    try {
      await widget.backendGateway.upsertWatchlistItem(request);
      if (!mounted) {
        return;
      }

      setState(() {
        _item = _withAveragePurchasePrice(request.averagePurchasePrice);
        _analysisSnapshotFuture = _loadAnalysisSnapshot();
        _technicalSignalFuture = _loadTechnicalSignal();
      });

      await widget.onChanged?.call();
    } finally {
      if (mounted) {
        setState(() {
          _isSaving = false;
        });
      }
    }
  }

  Future<void> _reloadAnalysisSnapshot() async {
    if (!mounted) {
      return;
    }

    setState(() {
      _analysisSnapshotFuture = _loadAnalysisSnapshot();
    });
  }

  Future<void> _reloadTechnicalSignal() async {
    if (!mounted) {
      return;
    }

    setState(() {
      _technicalSignalFuture = _loadTechnicalSignal();
    });
  }

  @override
  Widget build(BuildContext context) {
    return StockDetailView(
      item: _item,
      analysisSnapshotFuture: _analysisSnapshotFuture,
      technicalSignalFuture: _technicalSignalFuture,
      isSaving: _isSaving,
      onEdit: _editWatchlistItem,
      onRetryAnalysis: _reloadAnalysisSnapshot,
      onRetryTechnicalSignal: _reloadTechnicalSignal,
    );
  }
}
