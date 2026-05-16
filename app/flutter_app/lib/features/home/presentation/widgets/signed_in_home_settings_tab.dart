import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/material.dart';

import 'alert_settings_card.dart';
import 'info_card.dart';

class SignedInHomeSettingsTab extends StatelessWidget {
  const SignedInHomeSettingsTab({
    super.key,
    required this.user,
    required this.showAdvancedProfileInfo,
    required this.onToggleAdvancedProfileInfo,
    required this.onRefresh,
    required this.alertSettingsFuture,
    required this.cachedAlertSettings,
    required this.alertSettingsErrorText,
    required this.isSavingAlertSettings,
    required this.onEditAlertSettings,
    required this.onAlertSettingsLoaded,
  });

  final User user;
  final bool showAdvancedProfileInfo;
  final VoidCallback onToggleAdvancedProfileInfo;
  final Future<void> Function() onRefresh;
  final Future<Map<String, dynamic>> alertSettingsFuture;
  final Map<String, dynamic>? cachedAlertSettings;
  final String? alertSettingsErrorText;
  final bool isSavingAlertSettings;
  final Future<void> Function() onEditAlertSettings;
  final ValueChanged<Map<String, dynamic>?> onAlertSettingsLoaded;

  @override
  Widget build(BuildContext context) {
    final bottomSafeArea = MediaQuery.paddingOf(context).bottom;

    return RefreshIndicator(
      onRefresh: onRefresh,
      child: ListView(
        padding: EdgeInsets.fromLTRB(24, 24, 24, 24 + bottomSafeArea),
        children: [
          Text(
            '내 설정',
            style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                  fontWeight: FontWeight.w700,
                ),
          ),
          const SizedBox(height: 8),
          Text(
            '알림 기준과 계정 정보를 이곳에서 관리합니다.',
            style: Theme.of(context).textTheme.bodyLarge?.copyWith(
                  color: const Color(0xFF4A5A56),
                ),
          ),
          const SizedBox(height: 24),
          InfoCard(
            title: '사용자 프로필',
            description: '자동 로그인 시에는 Firebase Auth에 있는 사용자 정보를 바로 표시합니다.',
            content: _buildProfileContent(),
            accentColor: const Color(0xFF156F63),
          ),
          const SizedBox(height: 8),
          Align(
            alignment: Alignment.centerLeft,
            child: TextButton.icon(
              onPressed: onToggleAdvancedProfileInfo,
              icon: Icon(
                showAdvancedProfileInfo
                    ? Icons.keyboard_arrow_up_rounded
                    : Icons.keyboard_arrow_down_rounded,
              ),
              label: Text(showAdvancedProfileInfo ? '고급 정보 숨기기' : '고급 정보 보기'),
            ),
          ),
          const SizedBox(height: 16),
          FutureBuilder<Map<String, dynamic>>(
            future: alertSettingsFuture,
            builder: (context, alertSnapshot) {
              if (alertSnapshot.connectionState == ConnectionState.done &&
                  alertSnapshot.hasData &&
                  cachedAlertSettings == null) {
                WidgetsBinding.instance.addPostFrameCallback((_) {
                  if (!context.mounted) {
                    return;
                  }

                  onAlertSettingsLoaded(alertSnapshot.data);
                });
              }

              return AlertSettingsCard(
                settings: cachedAlertSettings ?? alertSnapshot.data,
                isLoading: alertSnapshot.connectionState == ConnectionState.waiting &&
                    cachedAlertSettings == null,
                isSaving: isSavingAlertSettings,
                errorText: alertSettingsErrorText ??
                    (alertSnapshot.hasError ? alertSnapshot.error.toString() : null),
                onEdit: onEditAlertSettings,
              );
            },
          ),
        ],
      ),
    );
  }

  Map<String, dynamic> _buildProfileContent() {
    final content = <String, dynamic>{
      'email': user.email ?? 'null',
    };

    if (showAdvancedProfileInfo) {
      content['uid'] = user.uid;
    }

    return content;
  }
}
