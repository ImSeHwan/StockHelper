class WatchlistItemViewData {
  const WatchlistItemViewData({
    required this.stockSymbol,
    required this.stockName,
    required this.market,
    required this.averagePurchasePrice,
    required this.notificationsEnabled,
  });

  final String stockSymbol;
  final String stockName;
  final String market;
  final double? averagePurchasePrice;
  final bool notificationsEnabled;
}

