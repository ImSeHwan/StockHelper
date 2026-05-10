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

### 4. 뉴스 API
- 네이버 뉴스 API 프록시 함수 구현 완료
- 종목별 공유 캐시 구조 구현 완료
- 실호출 검증 완료
- 캐시 hit 검증 완료

### 5. 종목 검색 API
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

### 6. Flutter 앱 연결
- Android/iOS Firebase 설정 파일 연결 완료
  - `google-services.json`
  - `GoogleService-Info.plist`
- Firebase 초기화 연결 완료
- 이메일 회원가입/로그인 화면 구현 완료
- 로그인 후 bootstrap 흐름 구현 완료
  - 사용자 프로필 동기화
  - 알림 설정 읽기
  - 관심종목 목록 조회

### 7. Flutter 화면 구조 정리
- `main.dart` 최소화 완료
- feature-first 화면 구조 분리 완료
- `gateway/service` 분리 완료
- 관심종목 검색/추가 화면 별도 분리 완료

### 8. 관심종목 UX
- 검색 버튼으로 종목 검색
- 검색 결과 선택 시 종목코드/종목명/시장 자동 반영
- 평단가 선택 입력 가능
- 관심종목 조회/추가/삭제 가능
- 이미 등록된 종목은 검색 결과에서 `이미 추가됨` 표시
- 중복 관심종목 추가 방지 UX 반영 완료

## 현재 미완료 작업

### 1. KIS 현재가 조회 구현
- `kisClient` 실제 구현 필요
- 종목 현재가 조회 함수 구현 필요
- 국내주식 기준 우선 구현 필요

### 2. 가격 감시 로직 완성
- `runPriceAlertSweep`는 아직 골격 수준이다
- 등록 종목 전체 수집 후 실제 현재가 조회 필요
- 최고가/최저가 갱신 로직 필요
- 상승/하락 임계치 비교 로직 실제 연결 필요

### 3. 푸시 알림 완성
- FCM 토큰 저장 구조 필요
- 서버에서 조건 만족 시 FCM 발송 필요
- 중복 알림 방지 정책 실제 반영 필요
- 앱 푸시 수신/표시 UX 필요

### 4. 종목 상세 화면
- 관심종목 목록은 있지만 상세 화면은 아직 미완성이다
- 상세 화면에서 필요한 항목
  - 종목명/코드/시장
  - 현재가
  - 뉴스 목록
  - 평단가
  - 최고가/최저가
  - 알림 상태

### 5. 알림 설정 화면
- 알림 설정 값을 읽는 것만 연결됨
- 수정 UI는 아직 미구현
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
- 현재는 분석 및 기본 위젯 테스트 위주
- Functions 단위 테스트 부재
- 검색/관심종목/알림 흐름 테스트 추가 필요

## 다음 개발 우선순위

### 1순위
- KIS 현재가 조회 구현
- `runPriceAlertSweep` 실제 가격 감시 로직 연결
- 알림 조건 계산 구현

### 2순위
- FCM 토큰 저장 및 푸시 발송 연결
- 알림 설정 수정 화면 구현
- 종목 상세 화면 구현

### 3순위
- 최근 검색어 로컬 캐시
- 검색 UX 미세 개선
- 에러 상태/재시도 UX 보강

## 추천 개발 순서
1. KIS 현재가 조회 함수 구현
2. 가격 감시 스케줄 작업 완성
3. FCM 발송 연결
4. 알림 설정 수정 화면 구현
5. 종목 상세 화면 구현
6. 최근 검색어/검색 UX 보완
7. 테스트 확장

## 다음 작업 시작점
- 다음 구현은 `KIS 현재가 조회`부터 시작한다.
- 이유:
  - 현재 백엔드에서 가장 큰 미완성 영역이다.
  - 가격 감시/알림/상세 화면 모두 현재가 조회 구현에 의존한다.
  - 기능 체감 가치가 가장 크다.

## 현재 주요 기술 부채
- Functions 런타임이 아직 `nodejs20`이다.
- `firebase-functions` 버전 업그레이드 경고가 있다.
- 검색 공급자 구현은 KIS 종목정보파일 파싱 방식이므로 추후 안정성 점검이 필요하다.
- 검색어 캐시는 Firestore 기반이며, 장기적으로 읽기량 추적이 필요하다.

## 중요한 운영 원칙
- Firestore는 검색엔진처럼 사용하지 않는다.
- 종목 검색은 반드시 `검색 버튼`으로만 호출한다.
- 실전 KIS 앱키를 클라이언트에 직접 노출하지 않는다.
- 자동 타이핑 검색은 호출량과 비용 문제 때문에 기본 전략으로 사용하지 않는다.
- 앱 화면 구현보다 비용 구조와 호출 제어를 먼저 확인한다.

## 참고 파일
- 제품/정책 기준: [AGENT.md](/Users/imsehwan/StudioProjects/StockHelper/AGENT.md)
- 백엔드 초기 플랜: [BACKEND_PLAN.md](/Users/imsehwan/StudioProjects/StockHelper/BACKEND_PLAN.md)

