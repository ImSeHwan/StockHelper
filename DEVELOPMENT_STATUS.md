# StockHelper DEVELOPMENT_STATUS.md

## 문서 목적
- 현재까지 완료된 작업과 남은 작업을 빠르게 파악하기 위한 개발 상태 문서다.
- 이후 구현 시 우선순위와 주의사항을 잊지 않도록 유지한다.
- `AGENT.md`가 제품/아키텍처 원칙 문서라면, 이 문서는 실행 상태와 다음 일정 문서다.

## 현재 기준 요약
- 앱 이름은 `종목레이더`다.
- 프론트엔드는 `Flutter` 기반이다.
- 백엔드는 `Firebase Authentication + Firestore + Functions + FCM` 구조를 전제로 한다.
- 종목 검색은 `검색 버튼 클릭 시에만` 서버 검색 API를 호출한다.
- 종목 검색 공급자는 현재 `KIS 종목정보파일 기반`이다.
- 뉴스 조회는 `Firebase Functions -> 네이버 뉴스 API` 경유 구조다.
- 가격 감시/알림은 서버리스 주기 작업 구조를 사용한다.
- Firestore 설계에서는 기능 편의보다 비용 효율을 우선한다.

## 완료된 작업

### 1. 프로젝트/저장소 기본 설정
- Git 저장소 초기화 및 GitHub 원격 저장소 연결 완료
- `Secret.md` 분리 및 `.gitignore` 적용 완료
- 앱 표시명 `종목레이더` 반영 완료

### 2. Firebase 인프라 1차 설정
- Firebase 프로젝트 연결 완료
- 프로젝트 ID: `stockhelper-93cde`
- Authentication 사용 시작 완료
- Firestore 생성 완료
- Functions 사용 시작 및 배포 가능 상태 확인 완료
- Functions 시크릿 등록 완료
  - `NAVER_NEWS_CLIENT_ID`
  - `NAVER_NEWS_CLIENT_SECRET`
  - `KIS_APP_KEY`
  - `KIS_APP_SECRET`

### 3. Functions 백엔드 골격
- `getStockNews` 배포 완료
- `runPriceAlertSweep` 배포 완료
- 사용자 프로필/관심종목/알림설정 callable 함수 배포 완료
  - `ensureCurrentUserProfile`
  - `listCurrentUserWatchlist`
  - `upsertCurrentUserWatchlistItem`
  - `deleteCurrentUserWatchlistItem`
  - `getCurrentUserAlertSettings`
  - `updateCurrentUserAlertSettings`
- `searchStocks` callable 함수 배포 완료
- Functions 런타임 `Node.js 22` 업그레이드 완료
- `firebase-admin`, `firebase-functions` 의존성 상향 및 재배포 완료
- KIS 현재가 조회 클라이언트 구현 완료
- 앱 홈 현재가 조회를 `실시간 KIS 호출`이 아닌 `서버 저장 최근 가격 표시` 구조로 전환 완료

### 4. Functions 리팩토링 및 테스트
- `runPriceAlertSweep`를 스케줄 진입점과 실행 로직으로 분리 완료
- 가격 알림 판정 로직을 순수 함수로 분리 완료
- 공통 요청 검증 헬퍼와 공통 에러 매핑 헬퍼 도입 완료
- 분석 스냅샷 파싱/정규화 로직을 별도 모듈로 분리 완료
- 저장소 정규화 함수 정리 완료
- 백엔드 핵심 순수 로직 단위 테스트 추가 완료

### 5. 뉴스 API
- 네이버 뉴스 API 프록시 함수 구현 완료
- 종목별 공유 캐시 구조 구현 완료
- 실호출 검증 완료
- 캐시 hit 검증 완료

### 6. 종목 검색 API
- 검색 버튼 기반 호출 정책 반영 완료
- Firestore `검색어 캐시` 구조 구현 완료
- KIS 공식 종목정보파일 기반 검색 공급자 구현 완료
  - KOSPI 종목정보파일
  - KOSDAQ 종목정보파일
- 검색 결과 정렬 우선순위 반영 완료
  - 종목코드 정확 일치
  - 종목명 정확 일치
  - 종목코드 prefix 일치
  - 종목명 prefix 일치
  - 종목코드 부분 포함
  - 종목명 부분 포함
- 실호출 검증 완료

### 7. Flutter 앱 연결
- Android/iOS Firebase 설정 파일 연결 완료
  - `google-services.json`
  - `GoogleService-Info.plist`
- Firebase 초기화 연결 완료
- 이메일 회원가입/로그인 화면 구현 완료
- 로그인 후 bootstrap 흐름 구현 완료
  - 사용자 프로필 동기화
  - 알림 설정 읽기
  - 관심종목 목록 조회
- 자동 로그인 지연 1차 개선 완료
  - `lastLoginAt` 제거
  - 프로필 문서 변경 시에만 쓰기
  - 프로필 동기화는 백그라운드 처리
  - 알림 설정은 홈 진입 후 지연 로드

### 8. Flutter 화면 구조 정리
- `main.dart` 최소화 완료
- feature-first 화면 구조 분리 완료
- `gateway/service` 분리 완료
- 관심종목 검색/추가 화면 별도 분리 완료

### 9. 관심종목 UX
- 검색 버튼으로 종목 검색
- 검색 결과 선택 시 종목코드/종목명/시장 자동 반영
- 평단가 선택 입력 가능
- 관심종목 조회/추가/삭제 가능
- 이미 등록된 종목은 검색 결과에서 `이미 추가됨` 표시
- 중복 관심종목 추가 방지 UX 반영 완료

## 현재 미완료 작업

### 1. KIS 현재가 조회 구현
- `kisClient` 구현 및 배포 완료
- 가격 감시 스케줄에서 종목별 현재가를 조회하고 관심종목 문서에 저장하도록 연결 완료
- 실운영 기준 토큰 발급/호출량 관찰은 계속 필요하다

### 2. 가격 감시 로직 완성
- `runPriceAlertSweep`에 종목별 현재가 조회 연결 완료
- 조회한 현재가를 관심종목 문서 `currentPrice/currentPriceAsOf`에 저장 완료
- 최고가/최저가 갱신 로직 연결 완료
- 상승/하락 임계치 비교 로직 연결 완료
- 알림 이벤트 기록 저장 연결 완료
- 실제 FCM 발송과 실운영 검증은 아직 남아 있다

### 3. 푸시 알림 완성
- FCM 토큰 저장 구조 연결 완료
- 서버에서 조건 만족 시 FCM 발송 경로 연결 완료
- 중복 알림 방지 정책 실제 반영 완료
- 상승은 새 최저가 갱신 시 24시간 이내 재알림 가능
- 하락은 첫 알림 이후 마지막 하락 알림 기준가 대비 추가 하락 시 재발송
- 국내 주식은 평일 거래 시간 외에는 가격 알림 체크를 건너뜀
- 앱 푸시 수신/표시 UX 필요

### 4. 종목 상세 화면
- 관심종목 탭에서 상세 화면으로 진입 가능하도록 구현 완료
- 상세 화면에서 노출하는 항목
  - 종목코드/종목명/시장
  - 현재가/현재가 기준 시각
  - 당일 최고가/당일 최저가
  - PER/PBR
  - 시가총액/거래량
  - 평단가
  - 관심종목 등록일/기준 최저가
  - 보유 후 최고가
  - 알림 상태

### 5. 알림 설정 화면
- 알림 설정 조회/수정 UI 구현 완료
- `AlertSettingsCard` 및 `AlertSettingsFormSheet`로 상승 퍼센트, 하락 퍼센트, 알림 on/off 수정 가능
- `updateCurrentUserAlertSettings` callable 연동 완료
- 설정 항목
  - 상승 퍼센트
  - 하락 퍼센트
  - 알림 on/off

### 6. 최근 검색어/최근 조회 UX
- 아직 미구현
- 로컬 캐시로 관리 예정

### 7. Firestore 규칙/비용 검토 보강
- 현재 규칙 초안은 존재
- 실제 사용 흐름 기준 보안 규칙 검증 추가 필요
- 읽기/쓰기 수를 줄이는 데이터 접근 점검 필요

### 8. 테스트 확장
- 현재는 분석 및 기본 위젯 테스트에 더해 Functions 핵심 순수 로직 테스트가 추가되었다.
- 검색/관심종목/알림의 통합 흐름 테스트와 에뮬레이터 기반 검증은 추가가 필요하다.

### 9. 알림 템플릿 설계
- 추가하려는 템플릿 후보
  - 돌파형
  - 눌림목형
  - 반등 확인형
  - 익절 신호형
  - 손절 경고형
  - 뉴스 발생형
- 현재 구조 기준 구현 가능성 판단
  - `익절 신호형`: 구현 가능
  - `손절 경고형`: 구현 가능
  - `돌파형`: 부분 가능
  - `눌림목형`: 부분 가능
  - `반등 확인형`: 부분 가능
  - `뉴스 발생형`: 부분 가능
- 판단 근거
  - 현재 이미 `currentPrice`, `averagePurchasePrice`, `lowestPriceSinceAdded`, `highestPriceSinceOwned`, `currentDayHighPrice`, `currentDayLowPrice`를 저장하고 있어 가격 기준 트리거는 만들 수 있다.
  - `news_cache`와 종목 뉴스 조회는 있으나, 뉴스 발생을 새 이벤트로 감지하는 수집/비교 로직은 아직 없다.
  - `눌림목형`과 `반등 확인형`은 보통 추세, 이동평균, 거래량 같은 보조 지표가 필요해서 현재 데이터만으로는 단순화된 버전만 가능하다.

## 다음 개발 우선순위

### 1순위
- 가격 감시 스케줄 실운영 검증
- 푸시 실수신 검증
- 푸시 수신/열람 UX 보완

### 2순위
- 최근 검색어 로컬 캐시
- 검색 UX 미세 개선

### 3순위
- 에러 상태/재시도 UX 보강

## 추천 개발 순서
1. 가격 감시 스케줄 실운영 검증
2. 푸시 실수신 검증
3. 푸시 수신/열람 UX 보완
4. 최근 검색어/검색 UX 보완
5. 검색 UX 미세 개선
6. 테스트 확장

## 다음 작업 시작점
- 다음 구현은 `가격 감시 스케줄 실운영 검증` 또는 `푸시 수신/열람 UX 보완`부터 시작한다.
- 이유:
  - 현재가 조회, 저장, 푸시 발송 경로는 코드상 연결됐다.
  - 이제 실사용 기준으로 스케줄/푸시가 의도대로 동작하는지 검증이 중요하다.
  - 종목 상세 화면은 이미 구현됐고, 이제 푸시 경험과 탐색 보완이 남아 있다.

## 현재 주요 기술 부채
- 검색 공급자 구현은 KIS 종목정보파일 파싱 방식이므로 추후 안정성 점검이 필요하다.
- 검색어 캐시는 Firestore 기반이며, 장기적으로 읽기량 추적이 필요하다.
- 가격 알림 실행 로직은 분리되었지만, 통합 테스트와 실제 운영 관찰은 아직 더 필요하다.

## 중요한 운영 원칙
- Firestore는 검색엔진처럼 사용하지 않는다.
- 종목 검색은 반드시 `검색 버튼`으로만 호출한다.
- 실전 KIS 앱키를 클라이언트에 직접 노출하지 않는다.
- 자동 타이핑 검색은 호출량과 비용 문제 때문에 기본 전략으로 사용하지 않는다.
- 앱 화면 구현보다 비용 구조와 호출 제어를 먼저 확인한다.

## 참고 파일
- 제품/정책 기준: [AGENT.md](/Users/imsehwan/StudioProjects/StockHelper/AGENT.md)
- 백엔드 초기 플랜: [BACKEND_PLAN.md](/Users/imsehwan/StudioProjects/StockHelper/BACKEND_PLAN.md)
