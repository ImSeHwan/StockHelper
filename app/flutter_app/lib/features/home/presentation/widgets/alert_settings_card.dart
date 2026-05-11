import 'package:flutter/material.dart';

class AlertSettingsCard extends StatelessWidget {
  const AlertSettingsCard({
    super.key,
    required this.settings,
    required this.isLoading,
    required this.isSaving,
    required this.errorText,
    required this.onEdit,
  });

  final Map<String, dynamic>? settings;
  final bool isLoading;
  final bool isSaving;
  final String? errorText;
  final Future<void> Function() onEdit;

  @override
  Widget build(BuildContext context) {
    final content = _buildRows();

    return DecoratedBox(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(24),
        boxShadow: const [
          BoxShadow(
            blurRadius: 28,
            color: Color(0x10000000),
            offset: Offset(0, 10),
          ),
        ],
      ),
      child: Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Container(
                  width: 12,
                  height: 12,
                  decoration: const BoxDecoration(
                    color: Color(0xFF5F7C28),
                    shape: BoxShape.circle,
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: Text(
                    '알림 설정',
                    style: Theme.of(context).textTheme.titleMedium?.copyWith(
                          fontWeight: FontWeight.w700,
                        ),
                  ),
                ),
                OutlinedButton.icon(
                  onPressed: isLoading || isSaving ? null : onEdit,
                  icon: isSaving
                      ? const SizedBox(
                          width: 16,
                          height: 16,
                          child: CircularProgressIndicator(strokeWidth: 2),
                        )
                      : const Icon(Icons.tune_rounded),
                  label: Text(isSaving ? '저장 중' : '수정'),
                ),
              ],
            ),
            const SizedBox(height: 12),
            Text(
              '상승/하락 퍼센트와 알림 사용 여부를 직접 바꿀 수 있습니다.',
              style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                    color: const Color(0xFF4F5E5B),
                  ),
            ),
            const SizedBox(height: 16),
            if (errorText != null) ...[
              Container(
                width: double.infinity,
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: const Color(0xFFFCEDEA),
                  borderRadius: BorderRadius.circular(14),
                ),
                child: Text(
                  errorText!,
                  style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                        color: const Color(0xFF8C3124),
                      ),
                ),
              ),
              const SizedBox(height: 14),
            ],
            ...content,
          ],
        ),
      ),
    );
  }

  List<Widget> _buildRows() {
    if (isLoading) {
      return const [
        Padding(
          padding: EdgeInsets.symmetric(vertical: 12),
          child: Center(child: CircularProgressIndicator()),
        ),
      ];
    }

    final value = settings;
    if (value == null) {
      return const [
        Text('설정 데이터를 불러오지 못했습니다.'),
      ];
    }

    final rise = _parseDouble(value['riseThresholdPercent']);
    final drop = _parseDouble(value['dropThresholdPercent']);
    final enabled =
        value['notificationsEnabled'] == true || value['notificationsEnabled'] == 'true';

    return [
      _LabeledValueRow(label: '상승 기준', value: '${_formatPercent(rise)}%'),
      const SizedBox(height: 10),
      _LabeledValueRow(label: '하락 기준', value: '${_formatPercent(drop)}%'),
      const SizedBox(height: 10),
      _LabeledValueRow(label: '알림 사용', value: enabled ? '켜짐' : '꺼짐'),
    ];
  }

  String _formatPercent(double? value) {
    if (value == null) {
      return '-';
    }

    final fixed = value.toStringAsFixed(2);
    return fixed.replaceFirst(RegExp(r'\.?0+$'), '');
  }

  double? _parseDouble(Object? value) {
    if (value is num) {
      return value.toDouble();
    }

    if (value is String && value.trim().isNotEmpty) {
      return double.tryParse(value.trim());
    }

    return null;
  }
}

class _LabeledValueRow extends StatelessWidget {
  const _LabeledValueRow({
    required this.label,
    required this.value,
  });

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        SizedBox(
          width: 150,
          child: Text(
            label,
            style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                  fontWeight: FontWeight.w600,
                ),
          ),
        ),
        Expanded(
          child: Text(
            value,
            style: Theme.of(context).textTheme.bodyMedium,
          ),
        ),
      ],
    );
  }
}

class AlertSettingsFormResult {
  const AlertSettingsFormResult({
    required this.riseThresholdPercent,
    required this.dropThresholdPercent,
    required this.notificationsEnabled,
  });

  final double riseThresholdPercent;
  final double dropThresholdPercent;
  final bool notificationsEnabled;
}

class AlertSettingsFormSheet extends StatefulWidget {
  const AlertSettingsFormSheet({
    super.key,
    required this.initialSettings,
  });

  final Map<String, dynamic> initialSettings;

  @override
  State<AlertSettingsFormSheet> createState() => _AlertSettingsFormSheetState();
}

class _AlertSettingsFormSheetState extends State<AlertSettingsFormSheet> {
  final _formKey = GlobalKey<FormState>();
  late final TextEditingController _riseController;
  late final TextEditingController _dropController;
  late bool _notificationsEnabled;

  @override
  void initState() {
    super.initState();
    _riseController = TextEditingController(
      text: _formatInitial(widget.initialSettings['riseThresholdPercent']),
    );
    _dropController = TextEditingController(
      text: _formatInitial(widget.initialSettings['dropThresholdPercent']),
    );
    _notificationsEnabled =
        widget.initialSettings['notificationsEnabled'] == true ||
        widget.initialSettings['notificationsEnabled'] == 'true';
  }

  @override
  void dispose() {
    _riseController.dispose();
    _dropController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final bottomInset = MediaQuery.viewInsetsOf(context).bottom;
    final bottomSafeArea = MediaQuery.paddingOf(context).bottom;

    return SafeArea(
      top: false,
      child: Padding(
        padding: EdgeInsets.fromLTRB(
          24,
          24,
          24,
          24 + bottomInset + bottomSafeArea,
        ),
        child: Form(
          key: _formKey,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                '알림 설정 수정',
                style: Theme.of(context).textTheme.titleLarge?.copyWith(
                      fontWeight: FontWeight.w700,
                    ),
              ),
              const SizedBox(height: 10),
              Text(
                '사용자별 상승/하락 퍼센트와 알림 사용 여부를 저장합니다.',
                style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                      color: const Color(0xFF4F5E5B),
                    ),
              ),
              const SizedBox(height: 20),
              TextFormField(
                controller: _riseController,
                keyboardType: const TextInputType.numberWithOptions(decimal: true),
                decoration: const InputDecoration(
                  labelText: '상승 퍼센트',
                  hintText: '예: 10',
                  border: OutlineInputBorder(),
                  suffixText: '%',
                ),
                validator: _validatePercent,
              ),
              const SizedBox(height: 16),
              TextFormField(
                controller: _dropController,
                keyboardType: const TextInputType.numberWithOptions(decimal: true),
                decoration: const InputDecoration(
                  labelText: '하락 퍼센트',
                  hintText: '예: 10',
                  border: OutlineInputBorder(),
                  suffixText: '%',
                ),
                validator: _validatePercent,
              ),
              const SizedBox(height: 10),
              SwitchListTile(
                contentPadding: EdgeInsets.zero,
                title: const Text('푸시 알림 사용'),
                value: _notificationsEnabled,
                onChanged: (value) {
                  setState(() {
                    _notificationsEnabled = value;
                  });
                },
              ),
              const SizedBox(height: 12),
              SizedBox(
                width: double.infinity,
                child: FilledButton(
                  onPressed: _submit,
                  child: const Text('저장'),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  String? _validatePercent(String? value) {
    final text = value?.trim() ?? '';
    if (text.isEmpty) {
      return '퍼센트를 입력해주세요.';
    }

    final parsed = double.tryParse(text);
    if (parsed == null) {
      return '숫자로 입력해주세요.';
    }

    if (parsed < 0) {
      return '0 이상으로 입력해주세요.';
    }

    return null;
  }

  void _submit() {
    if (!_formKey.currentState!.validate()) {
      return;
    }

    Navigator.of(context).pop(
      AlertSettingsFormResult(
        riseThresholdPercent: double.parse(_riseController.text.trim()),
        dropThresholdPercent: double.parse(_dropController.text.trim()),
        notificationsEnabled: _notificationsEnabled,
      ),
    );
  }

  String _formatInitial(Object? value) {
    if (value is num) {
      final fixed = value.toDouble().toStringAsFixed(2);
      return fixed.replaceFirst(RegExp(r'\.?0+$'), '');
    }

    if (value is String && value.trim().isNotEmpty) {
      return value.trim();
    }

    return '10';
  }
}
