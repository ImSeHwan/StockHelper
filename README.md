# StockHelper

StockHelper는 Flutter 기반의 주식 도우미 앱입니다. 관심 종목의 현재가, 최신 뉴스, 알림 설정, 가격 추적, 일봉 기반 추천 종목 Top 10을 Firebase 백엔드와 연동해 제공합니다.

## 현재 상태

- 앱 프론트엔드와 Firebase 백엔드가 연결되어 있습니다.
- 종목 검색은 검색 버튼 기반 서버 검색 API를 사용합니다.
- 뉴스 조회는 Firebase Functions를 통해 네이버 뉴스 API를 프록시합니다.
- 가격 감시와 알림 판정은 서버 주기 작업에서 수행합니다.
- 추천 종목 Top 10은 KOSPI 시총 상위 200개를 하루 1회 분석해 Firestore 최신 스냅샷으로 저장합니다.
- 관심종목, 알림 설정, 디바이스 토큰은 Firestore에 저장합니다.
- 백엔드 핵심 로직은 일부 순수 함수로 분리되어 단위 테스트가 추가되어 있습니다.

## 주요 기능

- 이메일 로그인/회원가입
- 관심종목 추가/수정/삭제
- 종목 상세 보기
- 현재가 및 기본 시세 정보 표시
- 추천 종목 Top 10 조회
- 추천 근거 아코디언 상세 보기
- 추천 탭과 상세 화면의 기술적 신호 임계값 통일
- 종목 뉴스 조회
- 알림 설정 변경
- 가격 조건 충족 시 푸시 알림 수신
- 네트워크 오류 시 탭별 재시도 UI 제공

## 기술 스택

- Flutter
- Firebase Authentication
- Cloud Firestore
- Cloud Functions
- Firebase Cloud Messaging
- TypeScript
- Node.js 22

## 프로젝트 구조

```text
StockHelper/
  app/
    flutter_app/
  firebase/
    functions/
    firestore.rules
    firestore.indexes.json
    firebase.json
  AGENT.md
  BACKEND_PLAN.md
  DEVELOPMENT_STATUS.md
  Secret.md
```

## 로컬 실행

### Flutter 앱

```bash
cd app/flutter_app
flutter pub get
flutter run
```

### Firebase Functions

```bash
cd firebase/functions
npm install
npm run lint
npm test
```

### Firebase Emulator

```bash
cd firebase
firebase emulators:start
```

## 환경 설정

로컬 실행 전에 Firebase 설정과 시크릿이 필요합니다.

필요한 항목:

- Firebase 프로젝트 설정
- Functions 시크릿 값
- Firestore 규칙과 인덱스
- Android/iOS Firebase 설정 파일

주의:

- API 키는 Git에 커밋하지 않습니다.
- 배포용 시크릿은 Firebase Secret 또는 환경 변수로 관리합니다.
- `Secret.md`는 개인 참고용이며 공개 저장소에는 두지 않습니다.

## 배포

### Functions 배포

```bash
cd firebase
firebase deploy --only functions
```

### Firestore 규칙 배포

```bash
cd firebase
firebase deploy --only firestore:rules
```

### Firestore 인덱스 배포

```bash
cd firebase
firebase deploy --only firestore:indexes
```

## 백엔드 개요

### 주요 Functions

- `getStockNews`
- `getStockNewsCallable`
- `getStockAnalysisSnapshot`
- `getStockDailyCandles`
- `getCurrentStockRecommendations`
- `searchStocks`
- `runStockRecommendationSweep`
- `runPriceAlertSweep`
- `ensureCurrentUserProfile`
- `listCurrentUserWatchlist`
- `listCurrentUserWatchlistWithQuotes`
- `upsertCurrentUserWatchlistItem`
- `deleteCurrentUserWatchlistItem`
- `getCurrentUserAlertSettings`
- `updateCurrentUserAlertSettings`
- `registerCurrentDeviceToken`

### 백엔드 원칙

- 가격 알림은 사용자별이 아니라 전체 등록 종목 집합 기준으로 스케줄링합니다.
- 추천 종목은 장 마감 후 배치 결과를 최신 1회분만 유지합니다.
- Firestore는 검색엔진처럼 사용하지 않고, 검색어 캐시 저장소로만 사용합니다.
- 외부 API 호출량은 KIS와 네이버 뉴스 한도를 고려해야 합니다.
- 알림 중복 발송 방지는 반드시 유지합니다.

## 검증 상태

### 완료된 것

- Firebase 인증 연결
- 관심종목 CRUD
- 뉴스 캐시
- 가격 알림 스케줄
- 추천 종목 배치 및 추천 탭
- 실제 푸시 수신 확인
- 단위 테스트 기본 추가

### 추가 검증 필요

- Firestore 보안 규칙 테스트
- 에뮬레이터 기반 통합 테스트
- 실제 운영 트래픽에서의 호출량 관찰
- 알림 중복 방지 정책 점검

## 참고 문서

- [AGENT.md](./AGENT.md)
- [BACKEND_PLAN.md](./BACKEND_PLAN.md)
- [DEVELOPMENT_STATUS.md](./DEVELOPMENT_STATUS.md)

## TODO

- [ ] Firestore 규칙 테스트 추가
- [ ] 통합 테스트 확대
- [ ] 최근 검색어 로컬 저장소 추가
- [ ] 알림 수신 UX 보완
- [ ] 추천 배치 수동 실행용 dev entry 추가
- [ ] 운영 로그 정리
