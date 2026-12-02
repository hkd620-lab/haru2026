# 설치 안내 배너 — CC 독립 검토 3차(2차 P1 재검토) 원문

- 검토자: Claude Code(데스크톱 CC, 독립 검토 역할). 구현·수정 미참여.
- 검토 시각: 2026-12-03 KST 오전, 2차 기록 저장 뒤 같은 세션에서 수행. 이 문서 저장 시각 2026-12-03 08:25 KST 이후.
- 기준 원문: `docs/reviews/2026-12-03-install-banner-cc-review-2.md`(SHA-256 `c80e286a7567b5be92d1c77e3274634d7a4e0f196ca88d71008d10a066ad5af7`, 검토 시점에 변경 없음 확인).
- 대상: `/private/tmp/haru-persistent-install-guide`, 브랜치 `codex/persistent-install-guide`, HEAD `ac3c85da` 위 **미커밋 변경**.
- 검토한 파일과 SHA-256(검토 시점):
  - `frontend/src/app/services/appInstallState.ts` `18d6b3b4d754054cd489627d40c33f211d23894b47f6e9e357a7d9660ec3dd2d` (2차 이후 변경)
  - `frontend/test/appInstallState.test.mjs` `dc1b091c67246b0ed219f8a9e83b431e20667d0f279a7231b89b5b30a791c4f9` (2차 이후 변경)
  - `frontend/src/app/components/AppInstallBanner.css` `9ac30c7bea18ca2250e47a9e88bce8e9b357a935377b3d22b892c85c5183cb81` (2차 기록과 같은 값, 아래 기록 정정 참고)
  - `frontend/src/app/components/AppInstallBanner.tsx` `4bb0ab4e2f2d209b1ac2a4216aad7d5e7a3897c00a85ae3e39b6352578ccf9f1` (변경 없음)
  - `git diff frontend/src/main.tsx` 출력 `f547b5952d84d5ec4dd5bf00c629b0d2cb7adbeaa3c794e8a7f402dc9996b68c` (변경 없음)
  - `frontend/test/install-banner-preview/preview.tsx` `a77b7857cb44ca4f0b9954a8482b092ff4ad8bc6290c47bff54297ea185d6793`, `index.html` `37ad99221abd719d64aa3ea593ab3b28c3a4cd398601f519549fe80d4bab11d4`
- 검토 중 코드 파일 수정·커밋·push·병합·배포·Slack 게시 없음. 기존 원문(1차·2차 기록, 기장 검증 기록)은 수정하지 않음. 최종 답변 끝의 이 문서 저장 확인 줄(경로·크기·SHA-256)은 이 문서 자신에 포함할 수 없어 빠져 있음.

---

## 1. 재검토 요청 원문

> 2차 판정 원문 docs/reviews/2026-12-03-install-banner-cc-review-2.md 를 기준으로 마지막 P1만 재검토해 주세요. 기장 반영: appInstallState.ts에서 matchMedia 호출을 optional/try로 보호, media.addEventListener 함수 존재 확인 후 호출하고 없으면 addListener fallback, 리스너 등록 예외도 catch 처리. test/appInstallState.test.mjs 에 legacy addListener 전용 및 matchMedia throw 회귀시험을 추가했고 총3건 통과했습니다. CSS의 word-break:keep-all 추가도 확인해 주세요. 나머지 파일 변경 없음. 원문과 반영 내역을 함께 검토하고 승인/수정 후 승인/재설계 판정을 답해주세요. 코드는 수정하지 마세요. 원문은 새 docs/reviews/2026-12-03-install-banner-cc-review-3.md 에 저장해 주세요. 기존 원문 수정·Slack 게시·배포는 금지합니다.

## 2. 결과 원문

````markdown
## 3차 판정: 승인 (CC 독립 검토 기준). main 병합은 허대표님 승인 후

2차 기록(`2026-12-03-install-banner-cc-review-2.md`, 변경 없음 확인)의 마지막 P1인 "iOS 13에서 앱 진입 모듈이 실패해 모든 화면이 뜨지 않음"이 해결됐습니다. 남은 P1은 없습니다. `word-break: keep-all`도 문제없습니다. 다만 대규모(새 기능·홈화면) 멈춤 조건은 코드 품질과 별개이므로, main 병합은 여전히 허대표님 승인 후에 진행해야 합니다.

### P1 해결 확인 (`appInstallState.ts`)
- `:8-9`: `media`를 `MediaQueryList | undefined`로 두고, `window.matchMedia?.(...)`를 `try`로 감쌌습니다. `matchMedia`가 없거나 예외를 던져도 모듈을 읽는 과정이 멈추지 않습니다.
- `:10`: `isAppWindow`가 `media?.matches`를 써서 `media`가 없을 때도 안전합니다. iOS는 `navigator.standalone`으로 여전히 판정됩니다.
- `:44-48`: `typeof media?.addEventListener === 'function'`이면 그것을 쓰고, 아니면 `media?.addListener?.(...)`로 대신합니다(Safari / iOS 13). 등록 전체를 `try/catch`로 감쌌습니다.
- 모듈 최상위에 남은 다른 호출을 확인했습니다. `window.addEventListener`(`:36`, `:43`, `:49`)는 iOS 13에도 있고, 저장소 접근은 `try`로 감싸져 있습니다(`:12-20`). 이제 앱 시작을 막을 수 있는 최상위 호출은 보이지 않습니다.
- 회귀 시험: `test/appInstallState.test.mjs:53-68`은 `addEventListener` 없이 `addListener`만 있는 경우 모듈이 읽히고, 리스너가 등록되고, 콜백이 오면 설치로 바뀌는지 확인합니다. `:70-78`은 `matchMedia`가 예외를 던져도 모듈이 읽히고 `appinstalled`가 동작하는지 확인합니다. `?legacy`, `?unsupported` 쿼리로 모듈을 새로 읽어 이전 시험의 상태와 섞이지 않게 했습니다.

### `word-break: keep-all` 확인 (`AppInstallBanner.css:19`)
- 제목(`strong`)에만 적용돼 한국어 단어 중간에서 줄이 바뀌지 않습니다. 480px 이하 규칙(`:41`)은 글자 크기만 바꾸므로 그대로 이어집니다.
- 가장 긴 덩어리 "haru2026을"(17px 기준 약 90px)는 320px 화면의 제목 칸(약 174px)보다 짧아 넘칠 위험이 없습니다. 설치 방법 문단에는 적용되지 않아 긴 안내문 줄바꿈에도 영향이 없습니다.
- **기록 정정:** 2차 기록의 CSS SHA-256(`9ac30c7b…`)과 360px 측정값(접힘 79px, 펼침 252.5px, 320px 가로 넘침 없음)은 이미 `keep-all`이 들어간 파일 기준이었습니다. 파일 수정 시각은 08:21:28로, 2차 검토 초반에 파일을 읽은 뒤이자 측정용 복사(08:21:48) 직전입니다. 2차 본문은 이 줄을 언급하지 않았지만, 측정 결과와 판정에는 이미 반영돼 있었습니다. 2차 기록 자체는 정책대로 수정하지 않았습니다.

### 실행한 확인
- `node --import tsx --test test/appInstallState.test.mjs`: **3건 모두 통과**.
- `tsc --noEmit -p tsconfig.json`: 오류 0건.
- `main.tsx` 변경분과 `AppInstallBanner.tsx`는 2차 시점과 SHA-256이 같아 "나머지 파일 변경 없음"을 확인했습니다.
- `npm run build`는 worktree에 `dist`가 생기므로 이번에도 실행하지 않았습니다. 빌드는 기장의 통과 보고에 기댑니다.

### 병합 전 남은 확인 (막는 수준 아님, 2차 P2·P3 그대로)
- 새 시험이 CI에 연결되지 않았습니다(`package.json` 스크립트 없음, PR 워크플로는 `test:ai-import`, `test:export-modal`, `build`만 실행).
- 배너가 문서 흐름에 들어가 79px가 더해집니다. 화면 높이를 쓰는 `RecordPage`, `SayuPage`, `SettingsPage`, `LoginPage`, `AuthCallbackPage`, `LandingPage`, `HomePageV2`는 실제 화면 확인이 필요합니다.
- 실기기 시험이 없습니다: iOS 13 실기기의 앱 시작, iOS 홈 화면 설치, Samsung Internet, 카카오톡 인앱.
- `MergeViewerPage`의 고정 뷰어가 배너 하단 몇 px와 겹침, 설치 제안 이벤트를 보내지 않는 브라우저에서 설치 표시가 남는 한계, 컴퓨터용 Firefox 한계는 유지됩니다.
- **커밋 주의:** `frontend/node_modules` 심볼릭 링크가 추적되지 않은 파일로 잡힙니다. 파일을 지정해서 추가하세요.

### 정책
- 코드 검토 판정은 **승인**입니다. 8.1절 판정①에 해당하는 검토 결과이며, 병합·배포 승인이 아닙니다.
- 모든 화면 맨 위에 보이는 새 기능이라 대규모 멈춤 조건이 적용됩니다. main 병합 전에 허대표님 승인이 필요합니다.
- Firestore 경로, Functions, 포도 로고·앱 아이콘은 바뀌지 않았습니다.

> **Slack 기록용 확정 요약** — CC 독립 검토 3차(2026-12-03, `codex/persistent-install-guide`, HEAD `ac3c85da` 위 미커밋 변경): **승인.** 2차 P1(iOS 13에서 `MediaQueryList.addEventListener` 부재로 전 화면이 뜨지 않음) 해결 확인: `matchMedia` optional/try 보호, `addListener` 대체, 등록 예외 처리. 회귀 시험 2건 추가, 총 3건 통과, `tsc` 오류 0. `word-break: keep-all` 문제없음(2차 측정은 이미 이 줄 포함 기준이었음을 정정 기록). 남은 확인: 새 시험 CI 미연결, 79px 흐름 추가 화면 실기기 확인, iOS 13 실기기 미검증, `frontend/node_modules` 링크 커밋 제외. main 병합은 대규모 멈춤 조건에 따라 허대표님 승인 필요. Slack 게시·배포 없음.

이 결과 원문은 `docs/reviews/2026-12-03-install-banner-cc-review-3.md`에 저장했습니다(기존 원문은 수정하지 않음).
````
