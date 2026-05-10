import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/material.dart';

import '../../auth/presentation/email_auth_page.dart';
import '../../home/presentation/signed_in_home_page.dart';
import 'bootstrap_status_scaffold.dart';

class FirebaseBootstrapPage extends StatelessWidget {
  const FirebaseBootstrapPage({
    super.key,
    required this.firebaseReady,
    required this.firebaseError,
  });

  final bool firebaseReady;
  final String? firebaseError;

  @override
  Widget build(BuildContext context) {
    if (!firebaseReady) {
      return BootstrapStatusScaffold(
        title: 'Firebase 연결 준비 중',
        description:
            'Firebase 앱 등록과 설정 파일 연결이 끝나면 인증과 서버 함수를 바로 붙일 수 있습니다.',
        detail: firebaseError ??
            '현재는 Firebase 설정 파일이 아직 연결되지 않았을 가능성이 큽니다.',
        accentColor: const Color(0xFF9C6B2F),
      );
    }

    return StreamBuilder<User?>(
      stream: FirebaseAuth.instance.authStateChanges(),
      builder: (context, snapshot) {
        if (snapshot.connectionState == ConnectionState.waiting) {
          return const Scaffold(
            body: Center(child: CircularProgressIndicator()),
          );
        }

        final user = snapshot.data;
        if (user == null) {
          return const EmailAuthPage();
        }

        return SignedInHomePage(user: user);
      },
    );
  }
}

