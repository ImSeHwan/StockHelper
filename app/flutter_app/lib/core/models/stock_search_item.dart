class StockSearchItem {
  const StockSearchItem({
    required this.symbol,
    required this.name,
    required this.market,
  });

  final String symbol;
  final String name;
  final String market;

  factory StockSearchItem.fromMap(Map<dynamic, dynamic> map) {
    return StockSearchItem(
      symbol: map['symbol']?.toString() ?? '',
      name: map['name']?.toString() ?? '',
      market: map['market']?.toString() ?? 'domestic',
    );
  }
}
