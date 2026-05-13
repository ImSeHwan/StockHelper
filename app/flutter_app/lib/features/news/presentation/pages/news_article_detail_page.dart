import 'package:flutter/material.dart';
import 'package:webview_flutter/webview_flutter.dart';

import '../../../../core/models/stock_news_article.dart';

class NewsArticleDetailPage extends StatefulWidget {
  const NewsArticleDetailPage({
    super.key,
    required this.stockName,
    required this.article,
  });

  final String stockName;
  final StockNewsArticle article;

  @override
  State<NewsArticleDetailPage> createState() => _NewsArticleDetailPageState();
}

class _NewsArticleDetailPageState extends State<NewsArticleDetailPage> {
  late final Uri? _uri = _normalizedUri(widget.article.url);
  late final WebViewController? _controller = _buildController();
  int _progress = 0;
  String? _errorText;

  WebViewController? _buildController() {
    final uri = _uri;
    if (uri == null) {
      _errorText = '원문 링크 형식이 올바르지 않습니다.';
      return null;
    }

    return WebViewController()
      ..setJavaScriptMode(JavaScriptMode.unrestricted)
      ..setNavigationDelegate(
        NavigationDelegate(
          onProgress: (progress) {
            if (!mounted) {
              return;
            }

            setState(() {
              _progress = progress;
            });
          },
          onWebResourceError: (error) {
            if (!mounted || error.isForMainFrame == false) {
              return;
            }

            setState(() {
              _errorText = error.description;
            });
          },
        ),
      )
      ..loadRequest(uri);
  }

  Uri? _normalizedUri(String url) {
    final uri = Uri.tryParse(url);
    if (uri == null) {
      return null;
    }

    if (uri.scheme.toLowerCase() == 'http') {
      return uri.replace(scheme: 'https');
    }

    return uri;
  }

  @override
  Widget build(BuildContext context) {
    final controller = _controller;

    return Scaffold(
      appBar: AppBar(
        title: Text(widget.stockName),
      ),
      body: Column(
        children: [
          if (_progress < 100 && _errorText == null)
            LinearProgressIndicator(value: _progress / 100),
          Expanded(
            child: controller == null || _errorText != null
                ? _NewsWebViewErrorView(
                    title: widget.article.title,
                    url: widget.article.url,
                    errorText: _errorText ?? '원문 페이지를 열 수 없습니다.',
                  )
                : WebViewWidget(controller: controller),
          ),
        ],
      ),
    );
  }
}

class _NewsWebViewErrorView extends StatelessWidget {
  const _NewsWebViewErrorView({
    required this.title,
    required this.url,
    required this.errorText,
  });

  final String title;
  final String url;
  final String errorText;

  @override
  Widget build(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.all(24),
      children: [
        Text(
          title,
          style: Theme.of(context).textTheme.titleLarge?.copyWith(
                fontWeight: FontWeight.w700,
              ),
        ),
        const SizedBox(height: 16),
        Container(
          width: double.infinity,
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: const Color(0xFFFCEDEA),
            borderRadius: BorderRadius.circular(16),
          ),
          child: Text(
            errorText,
            style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                  color: const Color(0xFF8C3124),
                ),
          ),
        ),
        const SizedBox(height: 16),
        Text(
          '원문 링크',
          style: Theme.of(context).textTheme.titleMedium?.copyWith(
                fontWeight: FontWeight.w700,
              ),
        ),
        const SizedBox(height: 8),
        SelectableText(
          url,
          style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                color: const Color(0xFF2058A8),
              ),
        ),
      ],
    );
  }
}
