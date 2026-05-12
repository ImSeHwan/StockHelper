import 'package:flutter/material.dart';

import '../../../../core/models/watchlist_upsert_request.dart';

Future<WatchlistUpsertRequest?> showWatchlistItemFormSheet({
  required BuildContext context,
  required String stockSymbol,
  required String stockName,
  required String market,
  required String title,
  required String submitLabel,
  double? initialAveragePurchasePrice,
}) {
  return showModalBottomSheet<WatchlistUpsertRequest>(
    context: context,
    isScrollControlled: true,
    showDragHandle: true,
    builder: (context) => WatchlistItemFormSheet(
      stockSymbol: stockSymbol,
      stockName: stockName,
      market: market,
      title: title,
      submitLabel: submitLabel,
      initialAveragePurchasePrice: initialAveragePurchasePrice,
    ),
  );
}

class WatchlistItemFormSheet extends StatefulWidget {
  const WatchlistItemFormSheet({
    super.key,
    required this.stockSymbol,
    required this.stockName,
    required this.market,
    required this.title,
    required this.submitLabel,
    this.initialAveragePurchasePrice,
  });

  final String stockSymbol;
  final String stockName;
  final String market;
  final String title;
  final String submitLabel;
  final double? initialAveragePurchasePrice;

  @override
  State<WatchlistItemFormSheet> createState() => _WatchlistItemFormSheetState();
}

class _WatchlistItemFormSheetState extends State<WatchlistItemFormSheet> {
  late final TextEditingController _averagePriceController =
      TextEditingController(
        text: widget.initialAveragePurchasePrice == null
            ? ''
            : widget.initialAveragePurchasePrice!.toStringAsFixed(0),
      );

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
        stockSymbol: widget.stockSymbol,
        stockName: widget.stockName,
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
              widget.title,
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
            _ReadonlyField(label: '종목명', value: widget.stockName),
            const SizedBox(height: 12),
            _ReadonlyField(label: '종목코드', value: widget.stockSymbol),
            const SizedBox(height: 12),
            _ReadonlyField(label: '시장', value: widget.market),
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
                child: Text(widget.submitLabel),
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
