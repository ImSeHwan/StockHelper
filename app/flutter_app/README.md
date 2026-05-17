# StockHelper Flutter App

`종목레이더`의 Flutter 클라이언트입니다. Firebase Authentication, Firestore, Cloud Functions, FCM과 연결되어 있으며, 관심종목 현재가와 최신 뉴스, 알림 설정, 종목 검색 흐름을 담당합니다.

## Current Focus
- 이메일 기반 로그인/회원가입
- 관심종목 목록과 상세 화면
- 검색 버튼 기반 종목 검색
- 서버리스 뉴스 조회
- 서버 주기 작업 기반 가격 알림
- 알림 설정 및 디바이스 토큰 관리

## Project Structure
```text
lib/
  app/
  core/
    constants/
    models/
    services/
  features/
    auth/
    bootstrap/
    home/
    news/
    watchlist/
```

## Notes
- 서버 검색 API는 입력 중 자동 호출보다 검색 버튼 기반 호출을 우선합니다.
- 현재가는 서버에 저장된 최신 스냅샷을 우선 표시합니다.
- 최근 검색어나 최근 조회 종목은 로컬 저장소로 관리할 수 있습니다.
- 푸시 알림은 서버에서 계산하고, 앱은 수신/표시와 설정 관리에 집중합니다.
