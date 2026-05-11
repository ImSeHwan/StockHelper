class StockNewsArticle {
  const StockNewsArticle({
    required this.title,
    required this.description,
    required this.url,
    required this.source,
    required this.publishedAt,
  });

  final String title;
  final String description;
  final String url;
  final String source;
  final DateTime? publishedAt;
}

class StockNewsPayload {
  const StockNewsPayload({
    required this.stockSymbol,
    required this.stockName,
    required this.market,
    required this.cacheHit,
    required this.fetchedAt,
    required this.articles,
  });

  final String stockSymbol;
  final String stockName;
  final String market;
  final bool cacheHit;
  final DateTime? fetchedAt;
  final List<StockNewsArticle> articles;
}
