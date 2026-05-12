import 'package:flutter/material.dart';

import '../../../../core/models/stock_search_item.dart';
import '../../../../core/models/watchlist_upsert_request.dart';
import '../../../../core/services/backend_gateway.dart';

class StockSearchPage extends StatefulWidget {
  const StockSearchPage({
    super.key,
    required this.existingStockSymbols,
    BackendGateway? backendGateway,
  }) : _backendGateway = backendGateway;

  final BackendGateway? _backendGateway;
  final Set<String> existingStockSymbols;

  @override
  State<StockSearchPage> createState() => _StockSearchPageState();
}

class _StockSearchPageState extends State<StockSearchPage> {
  final TextEditingController _searchController = TextEditingController();
  late final BackendGateway _backendGateway =
      widget._backendGateway ?? BackendGateway();

  List<StockSearchItem> _results = const [];
  String _searchedQuery = '';
  String? _errorMessage;
  bool _isLoading = false;
  bool _hasSearched = false;

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  Future<void> _runSearch() async {
    final query = _searchController.text.trim();
    FocusScope.of(context).unfocus();

    if (query.length < 2) {
      setState(() {
        _hasSearched = false;
        _results = const [];
        _searchedQuery = '';
        _errorMessage = '검색어를 2자 이상 입력해주세요.';
      });
      return;
    }

    setState(() {
      _isLoading = true;
      _errorMessage = null;
      _hasSearched = true;
      _searchedQuery = query;
    });

    try {
      final results = await _backendGateway.searchStocks(query);
      if (!mounted) {
        return;
      }

      setState(() {
        _results = results;
      });
    } catch (_) {
      if (!mounted) {
        return;
      }

      setState(() {
        _results = const [];
        _errorMessage = '종목 검색 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.';
      });
    } finally {
      if (mounted) {
        setState(() {
          _isLoading = false;
        });
      }
    }
  }

  Future<void> _clearSearch() async {
    _searchController.clear();
    setState(() {
      _results = const [];
      _searchedQuery = '';
      _errorMessage = null;
      _hasSearched = false;
    });
  }

  Future<void> _selectStock(StockSearchItem item) async {
    if (widget.existingStockSymbols.contains(item.symbol)) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('${item.name}은(는) 이미 관심종목에 등록되어 있어요.')),
      );
      return;
    }

    final request = await showModalBottomSheet<WatchlistUpsertRequest>(
      context: context,
      isScrollControlled: true,
      showDragHandle: true,
      builder: (context) => _StockSelectionSheet(item: item),
    );

    if (!mounted || request == null) {
      return;
    }

    Navigator.of(context).pop(request);
  }

  String _buildCaption() {
    if (_errorMessage != null) {
      return _errorMessage!;
    }

    if (_isLoading) {
      return '검색 중입니다...';
    }

    if (!_hasSearched) {
      return '검색어를 입력한 뒤 검색 버튼을 눌러주세요.';
    }

    return '"$_searchedQuery" 검색 결과 ${_results.length}건';
  }

  Widget _buildBody(double bottomSafeArea) {
    if (_isLoading) {
      return const Center(child: CircularProgressIndicator());
    }

    if (!_hasSearched) {
      return const _SearchHintState();
    }

    if (_results.isEmpty) {
      return _SearchEmptyState(query: _searchedQuery);
    }

    return ListView.separated(
      padding: EdgeInsets.fromLTRB(16, 0, 16, 24 + bottomSafeArea),
      itemCount: _results.length,
      separatorBuilder: (_, _) => const SizedBox(height: 10),
      itemBuilder: (context, index) {
        final item = _results[index];
        final isAdded = widget.existingStockSymbols.contains(item.symbol);
        return _SearchResultTile(
          item: item,
          isAdded: isAdded,
          onTap: () => _selectStock(item),
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    final bottomSafeArea = MediaQuery.paddingOf(context).bottom;

    return Scaffold(
      appBar: AppBar(
        title: const Text('종목 검색'),
      ),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 16, 16, 12),
            child: Row(
              children: [
                Expanded(
                  child: TextField(
                    controller: _searchController,
                    textInputAction: TextInputAction.search,
                    onSubmitted: (_) => _runSearch(),
                    onChanged: (_) => setState(() {}),
                    decoration: InputDecoration(
                      prefixIcon: const Icon(Icons.search_rounded),
                      suffixIcon: _searchController.text.isEmpty
                          ? null
                          : IconButton(
                              tooltip: '검색어 지우기',
                              onPressed: _clearSearch,
                              icon: const Icon(Icons.close_rounded),
                            ),
                      hintText: '종목명 또는 종목코드 검색',
                      border: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(18),
                      ),
                    ),
                  ),
                ),
                const SizedBox(width: 12),
                FilledButton(
                  onPressed: _isLoading ? null : _runSearch,
                  child: const Text('검색'),
                ),
              ],
            ),
          ),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: Align(
              alignment: Alignment.centerLeft,
              child: Text(
                _buildCaption(),
                style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                      color: const Color(0xFF4F5E5B),
                    ),
              ),
            ),
          ),
          const SizedBox(height: 8),
          Expanded(child: _buildBody(bottomSafeArea)),
        ],
      ),
    );
  }
}

class _SearchHintState extends StatelessWidget {
  const _SearchHintState();

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 32),
        child: Text(
          '종목명 또는 종목코드를 2자 이상 입력하고 검색 버튼을 눌러주세요.',
          textAlign: TextAlign.center,
          style: Theme.of(context).textTheme.bodyLarge?.copyWith(
                color: const Color(0xFF5A6865),
              ),
        ),
      ),
    );
  }
}

class _SearchResultTile extends StatelessWidget {
  const _SearchResultTile({
    required this.item,
    required this.isAdded,
    required this.onTap,
  });

  final StockSearchItem item;
  final bool isAdded;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: isAdded ? const Color(0xFFF3F6F5) : Colors.white,
      borderRadius: BorderRadius.circular(18),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(18),
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Row(
            children: [
              Container(
                width: 48,
                height: 48,
                decoration: BoxDecoration(
                  color: const Color(0xFFE7F3EF),
                  borderRadius: BorderRadius.circular(16),
                ),
                child: const Icon(
                  Icons.candlestick_chart_rounded,
                  color: Color(0xFF0E5A46),
                ),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      item.name,
                      style: Theme.of(context).textTheme.titleMedium?.copyWith(
                            fontWeight: FontWeight.w700,
                          ),
                    ),
                    const SizedBox(height: 4),
                    Row(
                      children: [
                        Expanded(
                          child: Text(
                            '${item.symbol} · ${item.market}',
                            style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                                  color: const Color(0xFF5A6865),
                                ),
                          ),
                        ),
                        if (isAdded)
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 10,
                              vertical: 4,
                            ),
                            decoration: BoxDecoration(
                              color: const Color(0xFFDCEFE8),
                              borderRadius: BorderRadius.circular(999),
                            ),
                            child: Text(
                              '이미 추가됨',
                              style: Theme.of(context).textTheme.labelMedium?.copyWith(
                                    color: const Color(0xFF0E5A46),
                                    fontWeight: FontWeight.w700,
                                  ),
                            ),
                          ),
                      ],
                    ),
                  ],
                ),
              ),
              Icon(
                isAdded ? Icons.check_circle_rounded : Icons.chevron_right_rounded,
                color: isAdded ? const Color(0xFF0E5A46) : null,
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _StockSelectionSheet extends StatefulWidget {
  const _StockSelectionSheet({required this.item});

  final StockSearchItem item;

  @override
  State<_StockSelectionSheet> createState() => _StockSelectionSheetState();
}

class _StockSelectionSheetState extends State<_StockSelectionSheet> {
  final TextEditingController _averagePriceController = TextEditingController();

  @override
  void dispose() {
    _averagePriceController.dispose();
    super.dispose();
  }

  void _submit() {
    final averagePriceText = _averagePriceController.text.trim();
    final averagePrice =
        averagePriceText.isEmpty ? null : double.tryParse(averagePriceText);

    if (averagePriceText.isNotEmpty && averagePrice == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('평단가는 숫자 형식으로 입력해주세요.')),
      );
      return;
    }

    Navigator.of(context).pop(
      WatchlistUpsertRequest(
        stockSymbol: widget.item.symbol,
        stockName: widget.item.name,
        averagePurchasePrice: averagePrice,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final mq = MediaQuery.of(context);
    final bottomPadding = mq.viewInsets.bottom + mq.padding.bottom + 20;

    return Padding(
      padding: EdgeInsets.fromLTRB(20, 8, 20, bottomPadding),
      child: SingleChildScrollView(
        keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              '관심종목 추가',
              style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                    fontWeight: FontWeight.w700,
                  ),
            ),
            const SizedBox(height: 10),
            Text(
              '선택한 종목의 코드와 이름은 자동으로 입력됩니다. 보유 종목이면 평단가만 추가로 넣어주세요.',
              style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                    color: const Color(0xFF4F5E5B),
                  ),
            ),
            const SizedBox(height: 18),
            _ReadonlyField(label: '종목명', value: widget.item.name),
            const SizedBox(height: 12),
            _ReadonlyField(label: '종목코드', value: widget.item.symbol),
            const SizedBox(height: 12),
            _ReadonlyField(label: '시장', value: widget.item.market),
            const SizedBox(height: 12),
            TextField(
              controller: _averagePriceController,
              keyboardType: const TextInputType.numberWithOptions(decimal: true),
              decoration: const InputDecoration(
                labelText: '평단가 (선택)',
                hintText: '보유 종목이면 입력',
                border: OutlineInputBorder(),
              ),
            ),
            const SizedBox(height: 18),
            SizedBox(
              width: double.infinity,
              child: FilledButton(
                onPressed: _submit,
                child: const Text('관심종목으로 저장'),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _ReadonlyField extends StatelessWidget {
  const _ReadonlyField({required this.label, required this.value});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return TextField(
      controller: TextEditingController(text: value),
      enabled: false,
      decoration: InputDecoration(
        labelText: label,
        border: const OutlineInputBorder(),
      ),
    );
  }
}

class _SearchEmptyState extends StatelessWidget {
  const _SearchEmptyState({required this.query});

  final String query;

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 32),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(
              Icons.search_off_rounded,
              size: 44,
              color: Theme.of(context).colorScheme.primary.withValues(alpha: 0.55),
            ),
            const SizedBox(height: 14),
            Text(
              '조건에 맞는 종목이 없어요',
              style: Theme.of(context).textTheme.titleMedium?.copyWith(
                    fontWeight: FontWeight.w700,
                  ),
            ),
            const SizedBox(height: 8),
            Text(
              '"$query"에 대한 결과가 없습니다. 종목명이나 종목코드를 다시 확인해주세요.',
              textAlign: TextAlign.center,
              style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                    color: const Color(0xFF5A6865),
                  ),
            ),
          ],
        ),
      ),
    );
  }
}
