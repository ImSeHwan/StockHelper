import 'package:flutter_test/flutter_test.dart';

import 'package:flutter_app/app/stock_helper_app.dart';

void main() {
  testWidgets('shows firebase bootstrap status when Firebase is not ready',
      (WidgetTester tester) async {
    await tester.pumpWidget(
      const StockHelperApp(
        firebaseReady: false,
        firebaseError: 'Missing Firebase configuration',
      ),
    );

    expect(find.text('Firebase 연결 준비 중'), findsOneWidget);
    expect(find.textContaining('Missing Firebase configuration'), findsOneWidget);
  });
}
