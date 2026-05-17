import 'package:cloud_functions/cloud_functions.dart';

import '../constants/backend_constants.dart';
import '../models/bootstrap_result.dart';
import '../models/candle.dart';
import '../models/stock_recommendation.dart';
import '../models/stock_analysis_snapshot.dart';
import '../models/stock_news_article.dart';
import '../models/stock_search_item.dart';
import '../models/watchlist_item_view_data.dart';
import '../models/watchlist_upsert_request.dart';

class BackendGateway {
  BackendGateway({FirebaseFunctions? functions})
    : _functions =
          functions ?? FirebaseFunctions.instanceFor(region: functionsRegion);

  final FirebaseFunctions _functions;

  Future<Map<String, dynamic>> ensureCurrentUserProfile() async {
    final result = await _functions
        .httpsCallable('ensureCurrentUserProfile')
        .call();
    return _stringMap(result.data);
  }

  Future<Map<String, dynamic>> getCurrentUserAlertSettings() async {
    final result = await _functions
        .httpsCallable('getCurrentUserAlertSettings')
        .call();
    return _stringMap(result.data);
  }

  Future<Map<String, dynamic>> updateCurrentUserAlertSettings({
    required double riseThresholdPercent,
    required double dropThresholdPercent,
    required bool notificationsEnabled,
  }) async {
    final result = await _functions
        .httpsCallable('updateCurrentUserAlertSettings')
        .call({
          'riseThresholdPercent': riseThresholdPercent,
          'dropThresholdPercent': dropThresholdPercent,
          'notificationsEnabled': notificationsEnabled,
        });
    return _stringMap(result.data);
  }

  Future<List<WatchlistItemViewData>> listCurrentUserWatchlist() async {
    final result = await _functions
        .httpsCallable('listCurrentUserWatchlist')
        .call();
    return _watchlistItems(result.data);
  }

  Future<List<WatchlistItemViewData>>
  listCurrentUserWatchlistWithQuotes() async {
    final result = await _functions
        .httpsCallable('listCurrentUserWatchlistWithQuotes')
        .call();
    return _watchlistItems(result.data);
  }

  Future<BootstrapResult> bootstrap() async {
    final results = await Future.wait([
      ensureCurrentUserProfile(),
      getCurrentUserAlertSettings(),
      listCurrentUserWatchlistWithQuotes(),
    ]);

    return BootstrapResult(
      profile: results[0] as Map<String, dynamic>,
      alertSettings: results[1] as Map<String, dynamic>,
      watchlist: results[2] as List<WatchlistItemViewData>,
    );
  }

  Future<void> upsertWatchlistItem(WatchlistUpsertRequest request) async {
    await _functions
        .httpsCallable('upsertCurrentUserWatchlistItem')
        .call(request.toMap());
  }

  Future<void> deleteWatchlistItem(String stockSymbol) async {
    await _functions.httpsCallable('deleteCurrentUserWatchlistItem').call({
      'stockSymbol': stockSymbol,
    });
  }

  Future<void> registerCurrentDeviceToken({
    required String token,
    required String platform,
  }) async {
    await _functions.httpsCallable('registerCurrentDeviceToken').call({
      'token': token,
      'platform': platform,
    });
  }

  Future<List<StockSearchItem>> searchStocks(String query) async {
    final result = await _functions.httpsCallable('searchStocks').call({
      'query': query,
    });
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

  Future<StockNewsPayload> getStockNews({
    required String stockSymbol,
    required String stockName,
    required String market,
  }) async {
    final result = await _functions.httpsCallable('getStockNewsCallable').call({
      'stockSymbol': stockSymbol,
      'stockName': stockName,
      'market': market,
    });
    final data = _stringMap(result.data);
    final articles = data['articles'];

    return StockNewsPayload(
      stockSymbol: data['stockSymbol']?.toString() ?? stockSymbol,
      stockName: data['stockName']?.toString() ?? stockName,
      market: data['market']?.toString() ?? market,
      cacheHit: data['cacheHit'] == true || data['cacheHit'] == 'true',
      fetchedAt: _parseDateTime(data['fetchedAt']),
      articles: articles is List
          ? articles
                .whereType<Map>()
                .map(
                  (item) => StockNewsArticle(
                    title: _decodeHtmlEntities(item['title']?.toString() ?? ''),
                    description: _decodeHtmlEntities(
                      item['description']?.toString() ?? '',
                    ),
                    url: _normalizeArticleUrl(item['url']?.toString() ?? ''),
                    source: item['source']?.toString() ?? '',
                    publishedAt: _parseDateTime(item['publishedAt']),
                  ),
                )
                .where((item) => item.title.isNotEmpty && item.url.isNotEmpty)
                .toList()
          : const [],
    );
  }

  Future<StockAnalysisSnapshot> getStockAnalysisSnapshot({
    required String stockSymbol,
    required String stockName,
    required String market,
  }) async {
    final result = await _functions
        .httpsCallable('getStockAnalysisSnapshot')
        .call({
          'stockSymbol': stockSymbol,
          'stockName': stockName,
          'market': market,
        });
    final data = _stringMap(result.data);
    return StockAnalysisSnapshot.fromMap(data);
  }

  Future<StockRecommendationSnapshot> getCurrentStockRecommendations() async {
    final result = await _functions
        .httpsCallable('getCurrentStockRecommendations')
        .call();
    final data = _stringMap(result.data);
    return StockRecommendationSnapshot.fromMap(data);
  }

  Future<List<Candle>> getStockDailyCandles({
    required String stockSymbol,
    required String market,
  }) async {
    final result = await _functions.httpsCallable('getStockDailyCandles').call({
      'stockSymbol': stockSymbol,
      'market': market,
    });
    final data = _stringMap(result.data);
    final candles = data['candles'];

    if (candles is! List) {
      return const [];
    }

    return candles
        .whereType<Map>()
        .map((item) => Candle.fromMap(item.cast<String, dynamic>()))
        .where((item) => item.close > 0 && item.volume >= 0)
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
                item['notificationsEnabled'] == true ||
                item['notificationsEnabled'] == 'true',
            currentPrice: _parseDouble(item['currentPrice']),
            currentPriceAsOf: _parseDateTime(item['currentPriceAsOf']),
            currentDayHighPrice: _parseDouble(item['currentDayHighPrice']),
            currentDayLowPrice: _parseDouble(item['currentDayLowPrice']),
            per: _parseDouble(item['per']),
            pbr: _parseDouble(item['pbr']),
            marketCap: _parseDouble(item['marketCap']),
            volume: _parseDouble(item['volume']),
            addedAt: _parseDateTime(item['addedAt']),
            lowestPriceSinceAdded: _parseDouble(item['lowestPriceSinceAdded']),
            highestPriceSinceOwned: _parseDouble(
              item['highestPriceSinceOwned'],
            ),
            lastRiseAlertReferencePrice: _parseDouble(
              item['lastRiseAlertReferencePrice'],
            ),
            lastDropAlertReferencePrice: _parseDouble(
              item['lastDropAlertReferencePrice'],
            ),
          ),
        )
        .where(
          (item) => item.stockSymbol.isNotEmpty && item.stockName.isNotEmpty,
        )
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

  DateTime? _parseDateTime(Object? value) {
    if (value is String && value.trim().isNotEmpty) {
      final parsed = DateTime.tryParse(value.trim());
      if (parsed == null) {
        return null;
      }

      return parsed.isUtc ? parsed.toLocal() : parsed;
    }

    return null;
  }

  String _decodeHtmlEntities(String value) {
    try {
      if (value.isEmpty) {
        return value;
      }

      var decoded = value;
      const namedEntities = <String, String>{
        '&quot;': '"',
        '&#34;': '"',
        '&apos;': '\'',
        '&#39;': '\'',
        '&amp;': '&',
        '&lt;': '<',
        '&gt;': '>',
        '&nbsp;': ' ',
      };

      namedEntities.forEach((entity, character) {
        decoded = decoded.replaceAll(entity, character);
      });

      decoded = decoded.replaceAllMapped(RegExp(r'&#(x?[0-9A-Fa-f]+);'), (
        match,
      ) {
        final raw = match.group(1);
        if (raw == null || raw.isEmpty) {
          return match.group(0) ?? '';
        }

        final isHex = raw.startsWith('x') || raw.startsWith('X');
        final numberPart = isHex ? raw.substring(1) : raw;
        final codePoint = isHex
            ? int.tryParse(numberPart, radix: 16)
            : int.tryParse(numberPart);

        if (codePoint == null) {
          return match.group(0) ?? '';
        }

        return String.fromCharCode(codePoint);
      });

      return decoded.trim();
    } catch (_) {
      return value;
    }
  }

  String _normalizeArticleUrl(String value) {
    try {
      final uri = Uri.parse(value);
      if (uri.scheme.toLowerCase() == 'http') {
        return uri.replace(scheme: 'https').toString();
      }

      return value;
    } catch (_) {
      return value;
    }
  }
}
