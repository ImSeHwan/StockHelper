import 'package:cloud_functions/cloud_functions.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:flutter/material.dart';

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

  runApp(StockHelperApp(
    firebaseReady: firebaseReady,
    firebaseError: firebaseError,
  ));
}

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
      title: 'StockHelper',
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
          return const AuthPlaceholderPage();
        }

        return SignedInHomePage(user: user);
      },
    );
  }
}

class BootstrapStatusScaffold extends StatelessWidget {
  const BootstrapStatusScaffold({
    super.key,
    required this.title,
    required this.description,
    required this.detail,
    required this.accentColor,
  });

  final String title;
  final String description;
  final String detail;
  final Color accentColor;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 560),
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: DecoratedBox(
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(24),
                boxShadow: const [
                  BoxShadow(
                    blurRadius: 32,
                    color: Color(0x12000000),
                    offset: Offset(0, 12),
                  ),
                ],
              ),
              child: Padding(
                padding: const EdgeInsets.all(28),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Container(
                      width: 56,
                      height: 56,
                      decoration: BoxDecoration(
                        color: accentColor.withValues(alpha: 0.12),
                        borderRadius: BorderRadius.circular(18),
                      ),
                      child: Icon(
                        Icons.settings_rounded,
                        color: accentColor,
                        size: 30,
                      ),
                    ),
                    const SizedBox(height: 20),
                    Text(
                      title,
                      style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                            fontWeight: FontWeight.w700,
                          ),
                    ),
                    const SizedBox(height: 12),
                    Text(
                      description,
                      style: Theme.of(context).textTheme.bodyLarge,
                    ),
                    const SizedBox(height: 16),
                    Container(
                      width: double.infinity,
                      padding: const EdgeInsets.all(16),
                      decoration: BoxDecoration(
                        color: const Color(0xFFF4F0E7),
                        borderRadius: BorderRadius.circular(16),
                      ),
                      child: Text(
                        detail,
                        style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                              color: const Color(0xFF5F4A2B),
                            ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class AuthPlaceholderPage extends StatelessWidget {
  const AuthPlaceholderPage({super.key});

  @override
  Widget build(BuildContext context) {
    return BootstrapStatusScaffold(
      title: '로그인 화면 준비됨',
      description: 'Firebase Authentication 연결은 준비됐고, 다음 단계에서 이메일 로그인 UI를 붙이면 됩니다.',
      detail: '다음 구현 순서: 이메일 회원가입/로그인 화면 -> 사용자 프로필 초기화 -> 관심종목 화면 연결',
      accentColor: const Color(0xFF1D6B57),
    );
  }
}

class SignedInHomePage extends StatelessWidget {
  const SignedInHomePage({super.key, required this.user});

  final User user;

  Future<String> _loadBackendStatus() async {
    final callable = FirebaseFunctions.instance.httpsCallable(
      'getCurrentUserAlertSettings',
    );
    final result = await callable.call();
    return result.data.toString();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('StockHelper'),
      ),
      body: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              '로그인 연결 성공',
              style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                    fontWeight: FontWeight.w700,
                  ),
            ),
            const SizedBox(height: 8),
            Text(
              user.email ?? user.uid,
              style: Theme.of(context).textTheme.bodyLarge,
            ),
            const SizedBox(height: 24),
            Text(
              '백엔드 상태',
              style: Theme.of(context).textTheme.titleMedium?.copyWith(
                    fontWeight: FontWeight.w700,
                  ),
            ),
            const SizedBox(height: 12),
            FutureBuilder<String>(
              future: _loadBackendStatus(),
              builder: (context, snapshot) {
                if (snapshot.connectionState == ConnectionState.waiting) {
                  return const CircularProgressIndicator();
                }

                if (snapshot.hasError) {
                  return Text(
                    'Callable 테스트 전: Firebase 앱 등록과 로그인 UI를 마치면 이 영역이 실제 사용자 설정 값을 보여줍니다.\n오류: ${snapshot.error}',
                  );
                }

                return Text(snapshot.data ?? 'No data');
              },
            ),
          ],
        ),
      ),
    );
  }
}
