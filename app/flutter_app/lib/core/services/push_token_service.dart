import 'dart:async';

import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';

import 'backend_gateway.dart';

class PushTokenService {
  PushTokenService({
    FirebaseMessaging? messaging,
    BackendGateway? backendGateway,
    FlutterLocalNotificationsPlugin? localNotifications,
  })  : _messaging = messaging ?? FirebaseMessaging.instance,
        _backendGateway = backendGateway ?? BackendGateway(),
        _localNotifications = localNotifications ?? FlutterLocalNotificationsPlugin();

  static const AndroidNotificationChannel _foregroundChannel = AndroidNotificationChannel(
    'price_alerts_foreground',
    'Price Alerts Foreground',
    description: 'Foreground notifications for stock alerts and test messages.',
    importance: Importance.high,
  );

  final FirebaseMessaging _messaging;
  final BackendGateway _backendGateway;
  final FlutterLocalNotificationsPlugin _localNotifications;

  bool _foregroundNotificationsInitialized = false;
  StreamSubscription<RemoteMessage>? _foregroundMessageSubscription;

  Future<void> initializeForegroundNotifications() async {
    if (_foregroundNotificationsInitialized) {
      return;
    }

    const androidSettings = AndroidInitializationSettings('@mipmap/ic_launcher');
    const iosSettings = DarwinInitializationSettings();
    const initializationSettings = InitializationSettings(
      android: androidSettings,
      iOS: iosSettings,
    );

    await _localNotifications.initialize(initializationSettings);

    await _localNotifications
        .resolvePlatformSpecificImplementation<AndroidFlutterLocalNotificationsPlugin>()
        ?.createNotificationChannel(_foregroundChannel);

    await _messaging.setForegroundNotificationPresentationOptions(
      alert: true,
      badge: true,
      sound: true,
    );

    _foregroundMessageSubscription ??= FirebaseMessaging.onMessage.listen(
      (message) {
        unawaited(_showForegroundNotification(message));
      },
    );

    _foregroundNotificationsInitialized = true;
  }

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

  Future<void> _showForegroundNotification(RemoteMessage message) async {
    final notification = message.notification;
    if (notification == null) {
      return;
    }

    const androidDetails = AndroidNotificationDetails(
      'price_alerts_foreground',
      'Price Alerts Foreground',
      channelDescription: 'Foreground notifications for stock alerts and test messages.',
      importance: Importance.high,
      priority: Priority.high,
    );
    const iosDetails = DarwinNotificationDetails(
      presentAlert: true,
      presentBadge: true,
      presentSound: true,
    );
    const details = NotificationDetails(
      android: androidDetails,
      iOS: iosDetails,
    );

    await _localNotifications.show(
      notification.hashCode,
      notification.title,
      notification.body,
      details,
      payload: message.data.isEmpty ? null : message.data.toString(),
    );
  }
}
