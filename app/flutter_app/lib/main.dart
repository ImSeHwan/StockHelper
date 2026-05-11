import 'package:firebase_core/firebase_core.dart';
import 'package:flutter/material.dart';

import 'app/stock_helper_app.dart';
import 'core/services/push_token_service.dart';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();

  var firebaseReady = false;
  String? firebaseError;

  try {
    await Firebase.initializeApp();
    await PushTokenService().initializeForegroundNotifications();
    firebaseReady = true;
  } catch (error) {
    firebaseError = error.toString();
  }

  runApp(
    StockHelperApp(
      firebaseReady: firebaseReady,
      firebaseError: firebaseError,
    ),
  );
}
