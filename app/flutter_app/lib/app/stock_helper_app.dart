import 'package:flutter/material.dart';

import '../features/bootstrap/presentation/firebase_bootstrap_page.dart';

class StockHelperApp extends StatelessWidget {
  const StockHelperApp({
    super.key,
    required this.firebaseReady,
    required this.firebaseError,
  });

  final bool firebaseReady;
  final String? firebaseError;

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: '종목레이더',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        colorScheme: ColorScheme.fromSeed(
          seedColor: const Color(0xFF0E5A46),
          brightness: Brightness.light,
        ),
        scaffoldBackgroundColor: const Color(0xFFF7F7F3),
        useMaterial3: true,
      ),
      home: FirebaseBootstrapPage(
        firebaseReady: firebaseReady,
        firebaseError: firebaseError,
      ),
    );
  }
}
