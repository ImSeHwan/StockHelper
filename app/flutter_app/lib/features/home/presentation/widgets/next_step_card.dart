import 'package:flutter/material.dart';

class NextStepCard extends StatelessWidget {
  const NextStepCard({
    super.key,
    required this.onSignOut,
  });

  final Future<void> Function() onSignOut;

  @override
  Widget build(BuildContext context) {
    return DecoratedBox(
      decoration: BoxDecoration(
        color: const Color(0xFF0F3B34),
        borderRadius: BorderRadius.circular(24),
      ),
      child: Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              '다음 구현 준비 완료',
              style: Theme.of(context).textTheme.titleLarge?.copyWith(
                    color: Colors.white,
                    fontWeight: FontWeight.w700,
                  ),
            ),
            const SizedBox(height: 10),
            Text(
              '이제 관심종목 상세, 알림 퍼센트 수정, 뉴스/현재가 조회 화면을 이어붙이면 됩니다.',
              style: Theme.of(context).textTheme.bodyLarge?.copyWith(
                    color: const Color(0xFFE3F2EE),
                  ),
            ),
            const SizedBox(height: 18),
            Wrap(
              spacing: 12,
              runSpacing: 12,
              children: [
                Chip(
                  label: const Text('관심종목 상세 연결'),
                  backgroundColor: Colors.white.withValues(alpha: 0.12),
                  labelStyle: const TextStyle(color: Colors.white),
                ),
                Chip(
                  label: const Text('알림 설정 수정'),
                  backgroundColor: Colors.white.withValues(alpha: 0.12),
                  labelStyle: const TextStyle(color: Colors.white),
                ),
                ActionChip(
                  label: const Text('로그아웃'),
                  onPressed: onSignOut,
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

