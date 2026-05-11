import 'dart:async';

import 'package:firebase_messaging/firebase_messaging.dart';

import 'backend_gateway.dart';

class PushTokenService {
  PushTokenService({
    FirebaseMessaging? messaging,
    BackendGateway? backendGateway,
  })  : _messaging = messaging ?? FirebaseMessaging.instance,
        _backendGateway = backendGateway ?? BackendGateway();

  final FirebaseMessaging _messaging;
  final BackendGateway _backendGateway;

  Future<void> registerCurrentDeviceToken() async {
    final settings = await _messaging.requestPermission();
    final authorized =
        settings.authorizationStatus == AuthorizationStatus.authorized ||
        settings.authorizationStatus == AuthorizationStatus.provisional;

    if (!authorized) {
      return;
    }

    final token = await _messaging.getToken();
    if (token == null || token.trim().isEmpty) {
      return;
    }

    await _backendGateway.registerCurrentDeviceToken(
      token: token,
      platform: _platformLabel,
    );

    _messaging.onTokenRefresh.listen((nextToken) {
      unawaited(
        _backendGateway.registerCurrentDeviceToken(
          token: nextToken,
          platform: _platformLabel,
        ),
      );
    });
  }

  String get _platformLabel {
    return 'flutter';
  }
}
