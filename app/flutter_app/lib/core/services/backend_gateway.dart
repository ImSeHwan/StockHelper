import 'package:cloud_functions/cloud_functions.dart';

import '../constants/backend_constants.dart';
import '../models/bootstrap_result.dart';
import '../models/stock_search_item.dart';
import '../models/watchlist_item_view_data.dart';
import '../models/watchlist_upsert_request.dart';

class BackendGateway {
  BackendGateway({
    FirebaseFunctions? functions,
  }) : _functions = functions ?? FirebaseFunctions.instanceFor(region: functionsRegion);

  final FirebaseFunctions _functions;

  Future<BootstrapResult> bootstrap() async {
    final ensureProfileResult =
        await _functions.httpsCallable('ensureCurrentUserProfile').call();
    final alertSettingsResult =
        await _functions.httpsCallable('getCurrentUserAlertSettings').call();
    final watchlistResult =
        await _functions.httpsCallable('listCurrentUserWatchlist').call();

    return BootstrapResult(
      profile: _stringMap(ensureProfileResult.data),
      alertSettings: _stringMap(alertSettingsResult.data),
      watchlist: _watchlistItems(watchlistResult.data),
    );
  }

  Future<void> upsertWatchlistItem(WatchlistUpsertRequest request) async {
    await _functions
        .httpsCallable('upsertCurrentUserWatchlistItem')
        .call(request.toMap());
  }

  Future<void> deleteWatchlistItem(String stockSymbol) async {
    await _functions
        .httpsCallable('deleteCurrentUserWatchlistItem')
        .call({'stockSymbol': stockSymbol});
  }

  Future<List<StockSearchItem>> searchStocks(String query) async {
    final result =
        await _functions.httpsCallable('searchStocks').call({'query': query});
    final data = _stringMap(result.data);
    final items = data['items'];

    if (items is! List) {
      return const [];
    }

    return items
        .whereType<Map>()
        .map(StockSearchItem.fromMap)
        .where((item) => item.symbol.isNotEmpty && item.name.isNotEmpty)
        .toList();
  }

  Map<String, dynamic> _stringMap(Object? data) {
    if (data is Map) {
      return data.map((key, value) => MapEntry(key.toString(), value));
    }

    return <String, dynamic>{'value': data};
  }

  List<WatchlistItemViewData> _watchlistItems(Object? data) {
    if (data is! List) {
      return const [];
    }

    return data
        .whereType<Map>()
        .map(
          (item) => WatchlistItemViewData(
            stockSymbol: item['stockSymbol']?.toString() ?? '',
            stockName: item['stockName']?.toString() ?? '',
            market: item['market']?.toString() ?? 'domestic',
            averagePurchasePrice: _parseDouble(item['averagePurchasePrice']),
            notificationsEnabled:
                item['notificationsEnabled'] == true || item['notificationsEnabled'] == 'true',
          ),
        )
        .where((item) => item.stockSymbol.isNotEmpty && item.stockName.isNotEmpty)
        .toList();
  }

  double? _parseDouble(Object? value) {
    if (value is num) {
      return value.toDouble();
    }

    if (value is String && value.trim().isNotEmpty) {
      return double.tryParse(value.trim());
    }

    return null;
  }
}
