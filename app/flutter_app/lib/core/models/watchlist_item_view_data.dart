class WatchlistItemViewData {
  const WatchlistItemViewData({
    required this.stockSymbol,
    required this.stockName,
    required this.market,
    required this.averagePurchasePrice,
    required this.notificationsEnabled,
    required this.currentPrice,
    required this.currentPriceAsOf,
    required this.currentDayHighPrice,
    required this.currentDayLowPrice,
    required this.per,
    required this.pbr,
    required this.marketCap,
    required this.volume,
    required this.addedAt,
    required this.lowestPriceSinceAdded,
    required this.highestPriceSinceOwned,
    required this.lastRiseAlertReferencePrice,
    required this.lastDropAlertReferencePrice,
  });

  final String stockSymbol;
  final String stockName;
  final String market;
  final double? averagePurchasePrice;
  final bool notificationsEnabled;
  final double? currentPrice;
  final DateTime? currentPriceAsOf;
  final double? currentDayHighPrice;
  final double? currentDayLowPrice;
  final double? per;
  final double? pbr;
  final double? marketCap;
  final double? volume;
  final DateTime? addedAt;
  final double? lowestPriceSinceAdded;
  final double? highestPriceSinceOwned;
  final double? lastRiseAlertReferencePrice;
  final double? lastDropAlertReferencePrice;

  WatchlistItemViewData copyWith({
    String? stockSymbol,
    String? stockName,
    String? market,
    double? averagePurchasePrice,
    bool? notificationsEnabled,
    double? currentPrice,
    DateTime? currentPriceAsOf,
    double? currentDayHighPrice,
    double? currentDayLowPrice,
    double? per,
    double? pbr,
    double? marketCap,
    double? volume,
    DateTime? addedAt,
    double? lowestPriceSinceAdded,
    double? highestPriceSinceOwned,
    double? lastRiseAlertReferencePrice,
    double? lastDropAlertReferencePrice,
  }) {
    return WatchlistItemViewData(
      stockSymbol: stockSymbol ?? this.stockSymbol,
      stockName: stockName ?? this.stockName,
      market: market ?? this.market,
      averagePurchasePrice: averagePurchasePrice ?? this.averagePurchasePrice,
      notificationsEnabled: notificationsEnabled ?? this.notificationsEnabled,
      currentPrice: currentPrice ?? this.currentPrice,
      currentPriceAsOf: currentPriceAsOf ?? this.currentPriceAsOf,
      currentDayHighPrice: currentDayHighPrice ?? this.currentDayHighPrice,
      currentDayLowPrice: currentDayLowPrice ?? this.currentDayLowPrice,
      per: per ?? this.per,
      pbr: pbr ?? this.pbr,
      marketCap: marketCap ?? this.marketCap,
      volume: volume ?? this.volume,
      addedAt: addedAt ?? this.addedAt,
      lowestPriceSinceAdded: lowestPriceSinceAdded ?? this.lowestPriceSinceAdded,
      highestPriceSinceOwned: highestPriceSinceOwned ?? this.highestPriceSinceOwned,
      lastRiseAlertReferencePrice:
          lastRiseAlertReferencePrice ?? this.lastRiseAlertReferencePrice,
      lastDropAlertReferencePrice:
          lastDropAlertReferencePrice ?? this.lastDropAlertReferencePrice,
    );
  }
}
