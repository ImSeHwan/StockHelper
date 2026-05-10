import 'watchlist_item_view_data.dart';

class BootstrapResult {
  const BootstrapResult({
    required this.profile,
    required this.alertSettings,
    required this.watchlist,
  });

  final Map<String, dynamic> profile;
  final Map<String, dynamic> alertSettings;
  final List<WatchlistItemViewData> watchlist;
}

