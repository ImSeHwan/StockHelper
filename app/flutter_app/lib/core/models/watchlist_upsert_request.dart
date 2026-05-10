class WatchlistUpsertRequest {
  const WatchlistUpsertRequest({
    required this.stockSymbol,
    required this.stockName,
    this.averagePurchasePrice,
  });

  final String stockSymbol;
  final String stockName;
  final double? averagePurchasePrice;

  Map<String, dynamic> toMap() {
    return {
      'stockSymbol': stockSymbol,
      'stockName': stockName,
      'market': 'domestic',
      'averagePurchasePrice': averagePurchasePrice,
      'notificationsEnabled': true,
    };
  }
}

