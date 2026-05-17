# StockHelper Backend Plan

## 목적
- Firebase 기반 서버리스 인프라를 먼저 세팅한다.
- 뉴스 API, 가격 감시, 사용자 데이터 저장의 최소 실행 골격을 먼저 만든다.
- Flutter 앱은 이 골격 위에 빠르게 연결할 수 있도록 API 계약과 데이터 구조를 먼저 고정한다.

## 작업 원칙
- 백엔드를 완성한 뒤 앱을 시작하는 방식이 아니라, 백엔드 골격을 먼저 만들고 핵심 화면과 빠르게 연결하는 방식을 따른다.
- 서버 책임은 최소한으로 유지한다.
- 종목 검색은 클라이언트 로컬 검색으로 유지한다.
- 뉴스 조회와 가격 감시/알림은 Firebase 서버리스 백엔드가 담당한다.
- 외부 API 키는 클라이언트에 두지 않는다.

## 작업 순서 체크리스트

### 0. 준비
- [x] Flutter 프로젝트 생성
- [x] Firebase 프로젝트 생성
- [x] Android 앱 등록
- [x] iOS 앱 등록
- [x] Firebase CLI 로그인
- [x] 프로젝트 로컬 초기화
- [x] `Secret.md` 기반 시크릿 목록 정리
- [x] `.gitignore`에 민감 정보 파일 제외 규칙 추가

### 1. Firebase 기본 세팅
- [x] Firebase Authentication 활성화
- [x] 이메일/비밀번호 로그인 활성화
- [x] Cloud Firestore 생성
- [x] Cloud Functions 초기화
- [x] Firebase Cloud Messaging 설정
- [x] 앱 환경별 Firebase 설정 파일 연결

### 2. Firestore 데이터 구조 세팅
- [x] 사용자 기본 문서 구조 정의
- [x] 관심종목 문서 구조 정의
- [x] 사용자 알림 설정 문서 구조 정의
- [x] 뉴스 캐시 문서 구조 정의
- [x] 알림 이력 문서 구조 정의
- [x] 인덱스 필요 여부 정리
- [x] 보안 규칙 초안 작성

### 3. Functions 기본 구조 세팅
- [x] TypeScript 기반 Functions 프로젝트 구성
- [x] 공통 환경 변수 로더 구성
- [x] 공통 에러 응답 형식 정의
- [x] 외부 API 클라이언트 추상화 구조 정의
- [x] 로깅 규칙 정의
- [x] 배포 스크립트 초안 구성

### 4. 1차 백엔드 기능 구현
- [x] 뉴스 조회 HTTP 함수 구현
- [x] 뉴스 캐시 저장/조회 구현
- [x] 관심종목 CRUD용 서버 구조 범위 결정
- [x] 가격 조회용 KIS 클라이언트 초안 구현
- [x] 가격 감시 스케줄 함수 뼈대 구현
- [x] 알림 판정 순수 로직 초안 구현
- [x] FCM 발송 함수 초안 구현

### 5. 검증
- [ ] 로컬 에뮬레이터 실행 확인
- [x] 뉴스 API 수동 호출 테스트
- [x] Firestore 읽기/쓰기 테스트
- [x] 스케줄 함수 로직 단위 테스트
- [ ] 인증된 사용자 기준 보안 규칙 테스트
- [x] 1개 종목 기준 알림 흐름 점검

### 6. 앱 연결 준비
- [x] Flutter에서 사용할 API 응답 스키마 확정
- [x] 에러 코드 규약 확정
- [x] 클라이언트 저장 데이터와 서버 문서 매핑 정리
- [x] 로그인 후 첫 화면 데이터 흐름 정리

## Firebase 초기 구조

### 권장 서비스
- Authentication: 이메일/비밀번호 로그인
- Firestore: 사용자 데이터, 관심종목, 뉴스 캐시, 알림 이력
- Cloud Functions: 뉴스 프록시, 가격 감시, 푸시 발송
- Cloud Messaging: 알림 전송

### 권장 프로젝트 구조
```text
StockHelper/
  AGENT.md
  BACKEND_PLAN.md
  Secret.md
  app/
    flutter_app/
  firebase/
    firebase.json
    .firebaserc
    firestore.rules
    firestore.indexes.json
    functions/
      package.json
      tsconfig.json
      src/
        index.ts
        config/
          env.ts
        core/
          errors/
          http/
          logger/
          utils/
        clients/
          kis/
          naver_news/
        features/
          news/
            domain/
            data/
            handlers/
          alerts/
            domain/
            data/
            jobs/
          watchlist/
            domain/
            data/
          quotes/
            data/
        shared/
          firestore/
          dto/
        tests/
```

### Functions 레이어 원칙
- `handlers`: HTTP 또는 scheduled entry point
- `domain`: 순수 비즈니스 로직
- `data`: Firestore, 외부 API 연동
- `clients`: KIS, 네이버 뉴스 API 클라이언트
- `shared`: 공통 DTO, Firestore helper, 응답 포맷
- `core/http`: 요청 검증과 입력 정규화 같은 경계 처리
- `tests`: 순수 로직과 정규화 함수 단위 테스트

## Firestore 초기 구조

### 컬렉션 초안
```text
users/{uid}
watchlists/{uid}/items/{stockSymbol}
user_alert_settings/{uid}
news_cache/{market}_{stockSymbol}
alert_events/{uid}/events/{eventId}
device_tokens/{uid}/tokens/{tokenId}
```

### 문서 초안

#### `users/{uid}`
- `email`
- `createdAt`
- `lastLoginAt`
- `displayName`

#### `watchlists/{uid}/items/{stockSymbol}`
- `stockSymbol`
- `stockName`
- `market`
- `addedAt`
- `averagePurchasePrice`
- `lowestPriceSinceAdded`
- `highestPriceSinceOwned`
- `lastRiseAlertTriggeredAt`
- `lastDropAlertTriggeredAt`
- `notificationsEnabled`

#### `user_alert_settings/{uid}`
- `riseThresholdPercent`
- `dropThresholdPercent`
- `notificationsEnabled`
- `updatedAt`

#### `news_cache/{market}_{stockSymbol}`
- `stockSymbol`
- `stockName`
- `market`
- `query`
- `articles`
- `fetchedAt`
- `expiresAt`
- `source`

#### `alert_events/{uid}/events/{eventId}`
- `stockSymbol`
- `direction`
- `triggerPrice`
- `referencePrice`
- `thresholdPercent`
- `triggeredAt`
- `sent`

### 알림 템플릿 1차 판단
- `익절 신호형`
  - 현재 구조에서 구현 가능
  - 이유: `averagePurchasePrice`와 `currentPrice`만으로 목표 수익률 도달 여부를 계산할 수 있다.
- `손절 경고형`
  - 현재 구조에서 구현 가능
  - 이유: `averagePurchasePrice`와 `currentPrice`만으로 기준 손실률 도달 여부를 계산할 수 있다.
- `돌파형`
  - 현재 구조에서 부분 가능
  - 이유: `currentPrice`, `currentDayHighPrice`, `highestPriceSinceOwned`는 있지만, 전일 고가/최근 N일 고점 같은 기준과 추세 판단용 데이터는 아직 없다.
- `눌림목형`
  - 현재 구조에서 부분 가능
  - 이유: 가격 되돌림 자체는 볼 수 있지만, 이동평균/추세/거래량 같은 보조 지표가 없어 정교한 눌림목 판정은 어렵다.
- `반등 확인형`
  - 현재 구조에서 부분 가능
  - 이유: 저점 이후 회복은 추적 가능하지만, 거래량 동반 반등이나 단기 추세 확인은 추가 데이터가 필요하다.
- `뉴스 발생형`
  - 현재 구조에서 부분 가능
  - 이유: 종목 뉴스 조회와 캐시는 있으나, 새로 발생한 뉴스를 상시 감지하는 수집/비교 파이프라인은 아직 없다.
- 권장 방향
  - 1차에는 `익절 신호형`, `손절 경고형`부터 시작하는 것이 가장 현실적이다.
  - 이후 `돌파형`을 추가할 때 전일 고가, 최근 N일 고점, 거래량 급증 데이터를 보강한다.
  - `뉴스 발생형`은 뉴스 수집 주기와 중복 제거 기준을 먼저 설계한 뒤 붙이는 편이 좋다.

#### `device_tokens/{uid}/tokens/{tokenId}`
- `token`
- `platform`
- `createdAt`
- `updatedAt`

## 1차 구현 범위

### 포함
- Firebase 프로젝트 연결
- 이메일 로그인/회원가입
- Firestore 기본 컬렉션 구조
- 뉴스 조회 서버리스 함수 1개
- 뉴스 캐시 로직 1차 구현
- KIS 현재가 조회 클라이언트 초안
- 가격 감시 스케줄 함수 뼈대
- 알림 판정 순수 함수 초안
- FCM 발송 흐름 초안
- 로컬/배포 환경 변수 관리 방식 정리

### 제외
- 관리자용 운영 화면
- 뉴스 고급 랭킹/추천 로직
- 대규모 캐시 최적화
- 다중 시장 지원
- 실시간 웹소켓 시세
- 실제 매매 연동
- 복잡한 포트폴리오 분석

## 현재 구현 현황

### 이미 구현된 흐름
- Firebase Authentication, Firestore, Functions, FCM 기반 백엔드 골격이 연결되어 있다.
- 뉴스 조회는 서버리스 프록시와 종목별 공유 캐시 구조로 동작한다.
- 종목 검색은 검색 버튼 기반 서버 검색 API로 동작한다.
- 관심종목 CRUD, 알림 설정, 디바이스 토큰 저장 경로가 연결되어 있다.
- 가격 조회와 알림 판정은 서버 주기 작업 기준으로 동작한다.
- 추천 종목은 `runStockRecommendationSweep`가 KOSPI 시총 상위 200개를 선별하고 최근 120일 일봉으로 Top 10을 계산해 최신 스냅샷으로 저장한다.
- 앱 상세 화면의 기술적 신호 임계값은 추천 배치와 같은 기준으로 맞춰졌다.
- `runPriceAlertSweep`는 스케줄 진입점과 실행 로직으로 분리되어 있다.
- 추천 배치와 일봉 기반 추천 엔진도 서비스/저장소 계층으로 분리되어 있다.
- 가격 알림 판정과 분석/캐시 정규화는 순수 함수로 분리되어 단위 테스트가 가능하다.

### 남은 보강 영역
- 실제 운영 트래픽 기준의 스케줄/알림 검증
- 추천 배치 실행 시간과 KIS 호출 안정성 관찰
- 통합 테스트와 Firestore 규칙 검증
- 알림 수신 UX와 최근 검색어 UX
- 검색 공급자와 캐시의 장기 안정성 관찰

## 1차 완료 기준
- Firebase Authentication으로 회원가입/로그인이 동작한다.
- Firestore에 사용자와 관심종목 문서를 저장할 수 있다.
- 뉴스 API 함수가 종목명 기준으로 응답을 반환한다.
- 뉴스 API 함수가 종목별 캐시를 사용한다.
- 스케줄 함수가 등록 종목 집합을 읽어 가격 조회 대상을 만들 수 있다.
- 가격 감시 로직이 순수 함수로 분리되어 테스트 가능하다.
- FCM 발송 경로가 코드상 연결되어 있다.
- 현재까지 핵심 경로는 대부분 구현되었고, 남은 것은 운영 검증과 통합 테스트다.

## 구현 우선순위
1. Firebase 초기화와 인증
2. Firestore 스키마와 규칙
3. 뉴스 API 서버리스 함수
4. 뉴스 캐시
5. KIS 가격 조회 클라이언트
6. 가격 감시 스케줄 함수
7. 푸시 알림 발송
8. Flutter 핵심 화면 연결

## 리스크와 메모
- `Secret.md`는 임시 저장소로만 쓰고, 실제 배포 시에는 Firebase 환경 변수 또는 Secret Manager로 옮겨야 한다.
- 뉴스 API는 서버 비용보다 외부 API 호출 한도 관리가 더 중요하다.
- 가격 감시 주기와 감시 대상 수가 늘어나면 KIS 호출 제한을 먼저 재검토해야 한다.
- Firestore 문서 구조는 Flutter 앱 연결 전에 최소 한 번 더 검토한다.
