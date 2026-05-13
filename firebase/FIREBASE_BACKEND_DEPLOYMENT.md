# Firebase Backend 배포 가이드

이 문서는 StockHelper의 Firebase 백엔드(Functions, Firestore rules, Firestore indexes)를 직접 배포할 때 따라할 수 있는 실무 절차를 정리한 문서입니다.

## 1. 배포 대상

현재 이 저장소의 Firebase 백엔드는 다음을 배포합니다.

- Cloud Functions
  - `getStockNews`
  - `runPriceAlertSweep`
- Firestore Rules
- Firestore Indexes

프로젝트 기본 ID는 `.firebaserc` 기준으로 `stockhelper-93cde`입니다.

## 2. 사전 준비

배포 전에 아래 항목을 먼저 확인합니다.

1. Firebase CLI가 설치되어 있어야 합니다.
2. Firebase 계정으로 로그인되어 있어야 합니다.
3. 배포할 프로젝트가 올바르게 선택되어 있어야 합니다.
4. Functions 의존성이 설치되어 있어야 합니다.
5. Functions 코드가 정상 빌드되어야 합니다.

## 3. 로컬 준비

터미널에서 아래 순서대로 진행합니다.

```bash
cd /Users/imsehwan/StudioProjects/StockHelper/firebase/functions
npm install
npm run lint
npm run build
```

`npm run lint`는 TypeScript 타입 검사를 포함한 정적 검사를 수행하고, `npm run build`는 실제 배포용 산출물인 `lib/`를 생성합니다.

## 4. 비밀값 준비

이 프로젝트는 로컬 실행용 비밀값과 배포용 비밀값을 구분해서 사용합니다.

### 로컬 실행

- `firebase/functions/.secret.local.example`을 복사해서 `firebase/functions/.secret.local`을 만듭니다.
- 아래 값을 채웁니다.
  - `NAVER_NEWS_CLIENT_ID`
  - `NAVER_NEWS_CLIENT_SECRET`
  - `KIS_APP_KEY`
  - `KIS_APP_SECRET`

### 운영 배포

실제 Firebase Functions에서 사용할 시크릿은 Firebase Secret Manager에 등록해야 합니다.

예시:

```bash
firebase functions:secrets:set NAVER_NEWS_CLIENT_ID
firebase functions:secrets:set NAVER_NEWS_CLIENT_SECRET
firebase functions:secrets:set KIS_APP_KEY
firebase functions:secrets:set KIS_APP_SECRET
```

각 명령을 실행하면 값 입력을 요청합니다.

## 5. 프로젝트 선택

배포 전에 현재 Firebase 프로젝트가 맞는지 확인합니다.

```bash
cd /Users/imsehwan/StudioProjects/StockHelper/firebase
firebase use
```

필요하다면 프로젝트를 직접 지정할 수도 있습니다.

```bash
firebase use stockhelper-93cde
```

## 6. 실제 배포

배포는 보통 아래 순서로 진행합니다.

### 6-1. Functions 빌드

```bash
cd /Users/imsehwan/StudioProjects/StockHelper/firebase/functions
npm run build
```

### 6-2. Firebase 배포

```bash
cd /Users/imsehwan/StudioProjects/StockHelper/firebase
firebase deploy --only functions,firestore:rules,firestore:indexes
```

이 명령은 다음을 함께 배포합니다.

- Functions
- Firestore Rules
- Firestore Indexes

필요하면 분리해서 배포할 수도 있습니다.

```bash
firebase deploy --only functions
firebase deploy --only firestore:rules
firebase deploy --only firestore:indexes
```

## 7. 배포 후 확인

배포 후에는 다음을 확인합니다.

1. Firebase 콘솔에서 Functions가 최신 버전으로 올라갔는지 확인합니다.
2. Firestore Rules가 반영되었는지 확인합니다.
3. 스케줄 함수 `runPriceAlertSweep`가 생성되었는지 확인합니다.
4. 앱에서 알림 설정과 푸시 토큰 등록이 정상인지 확인합니다.

## 8. 로컬 에뮬레이터 확인

배포 전에 로컬에서 먼저 확인하고 싶으면 Firebase Emulator를 사용합니다.

```bash
cd /Users/imsehwan/StudioProjects/StockHelper/firebase
firebase emulators:start
```

Functions만 따로 확인하려면 `firebase/functions/lib/dev/runPriceAlertSweepLocal.js` 같은 로컬 스크립트를 사용할 수도 있습니다.

## 9. 자주 막히는 부분

### 빌드는 되는데 배포가 실패하는 경우

- `.firebaserc`의 프로젝트 ID가 맞는지 확인합니다.
- Firebase 로그인 상태를 확인합니다.
- Secret Manager에 필요한 값이 등록되어 있는지 확인합니다.

### Functions 배포만 실패하는 경우

- `firebase/functions`에서 `npm run build`가 성공했는지 다시 확인합니다.
- TypeScript 에러가 남아 있는지 `npm run lint`로 확인합니다.

### 스케줄 함수가 기대대로 돌지 않는 경우

- Functions 로그를 확인합니다.
- `runPriceAlertSweep`가 `every 30 minutes` 스케줄로 등록되어 있는지 확인합니다.
- KIS API 키와 네트워크 상태를 확인합니다.

## 10. 추천 작업 순서

실제로는 아래 순서로 진행하면 가장 안전합니다.

```bash
cd /Users/imsehwan/StudioProjects/StockHelper/firebase/functions
npm install
npm run lint
npm run build

cd /Users/imsehwan/StudioProjects/StockHelper/firebase
firebase deploy --only functions,firestore:rules,firestore:indexes
```

## 11. 참고 파일

- [.firebaserc](/Users/imsehwan/StudioProjects/StockHelper/firebase/.firebaserc)
- [firebase/README.md](/Users/imsehwan/StudioProjects/StockHelper/firebase/README.md)
- [firebase/functions/package.json](/Users/imsehwan/StudioProjects/StockHelper/firebase/functions/package.json)
- [firebase/functions/src/index.ts](/Users/imsehwan/StudioProjects/StockHelper/firebase/functions/src/index.ts)
