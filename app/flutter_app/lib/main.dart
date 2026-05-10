import 'package:firebase_core/firebase_core.dart';
import 'package:flutter/material.dart';

import 'app/stock_helper_app.dart';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();

  var firebaseReady = false;
  String? firebaseError;

  try {
    await Firebase.initializeApp();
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

