# 설치 안내 배너 — CC 독립 검토 2차(1차 재검토) 원문

- 검토자: Claude Code(데스크톱 CC, 독립 검토 역할). 구현·수정 미참여.
- 검토 시각: 2026-12-03 KST 오전, 1차 기록(`2026-12-03-install-banner-cc-review-1.md`) 저장(08:19 KST) 뒤 같은 세션에서 수행. 이 문서 저장 시각 2026-12-03 08:22 KST 이후.
- 기준: `/private/tmp/haru-persistent-install-guide`, 브랜치 `codex/persistent-install-guide`, HEAD `ac3c85da` 위 **미커밋 변경**.
- 검토한 파일과 SHA-256(검토 시점):
  - `frontend/src/app/services/appInstallState.ts` `a3656662752bb9f9be082a377965909a46f5e274d0a84938572be870fc5fedf2`
  - `frontend/src/app/components/AppInstallBanner.tsx` `4bb0ab4e2f2d209b1ac2a4216aad7d5e7a3897c00a85ae3e39b6352578ccf9f1`
  - `frontend/src/app/components/AppInstallBanner.css` `9ac30c7bea18ca2250e47a9e88bce8e9b357a935377b3d22b892c85c5183cb81`
  - `frontend/test/appInstallState.test.mjs` `960a4155506349a3916deafb0e0bf8e9e1989b05635fad3a569a36bd1fad95f9`
  - `git diff frontend/src/main.tsx` 출력 `f547b5952d84d5ec4dd5bf00c629b0d2cb7adbeaa3c794e8a7f402dc9996b68c`
  - `frontend/test/install-banner-preview/` (1차와 같은 내용)
- 검토 중 코드 파일 수정·커밋·push·병합·배포·Slack 게시 없음. 측정은 세션 임시 폴더의 배너 복제 HTML(현재 CSS 복사본)로 수행. `npm run build`는 worktree에 `dist`가 생기므로 실행하지 않음.
- 이 문서는 허대표님이 허용한 원문 보존용 새 문서이며, 기존 문서(1차 기록, 기장 검증 기록)는 수정하지 않음. 최종 답변 끝에 붙인 이 문서의 저장 확인 줄(경로·크기·SHA-256)은 이 문서 자신에 포함할 수 없어 빠져 있음.

---

## 1. 재검토 요청 원문

> 원문 저장 후 같은 건 1차 재검토를 부탁합니다. 이전 판정과 질문 원문은 방금 저장한 docs/reviews/2026-12-03-install-banner-cc-review-1.md 전체를 먼저 읽고 그대로 기준으로 삼아 주세요(이전 판정 수정 후 승인). 기장 반영 내역: 배너 sticky/z-index 제거 → position relative로 정상 문서 흐름에 유지. no-print 및 @media print display:none!important 추가. 480px 이하 2열 compact 배치로 축소. 설치 이벤트는 services/appInstallState.ts 모듈에서 조기 수신하고 useSyncExternalStore로 연결. appinstalled/standalone/수락 시 저장소에 설치 표시, 새로운 beforeinstallprompt 수신 시 이전 설치 표시 제거. 수락 직후 숨김. 저장소 예외 처리. macOS Safari 안내, 좌우 safe area와 aria-controls 보완. test/appInstallState.test.mjs 신규 자동 시험 통과. 같은 파일 범위 및 새 services/appInstallState.ts와 test를 읽고, 남은 버그를 확인 후 최종 승인/수정 후 승인/재설계 판정을 답해주세요. 실제 iOS OS 설치는 미검증이며 일반 탭의 기존 설치 여부에는 한계가 있음을 유지합니다. 코드 수정 금지. 검토 질문·결과·시각·대상 ac3c85da 위 미커밋 변경의 원문은 기존 기록 수정 없이 새 docs/reviews/2026-12-03-install-banner-cc-review-2.md 에 보존해 주세요. Slack 게시나 배포는 하지 마세요.

## 2. 결과 원문

````markdown
## 2차 판정: 수정 후 승인 — 남은 필수 수정 1건(iOS 13에서 앱 전체가 뜨지 않음)

1차 기록(`2026-12-03-install-banner-cc-review-1.md`) 전체를 기준으로 다시 봤습니다. 1차에서 지적한 1~6번과 작은 지적은 Firefox 컴퓨터용 한계를 빼고 모두 반영됐습니다. 다만 새 상태 모듈이 **이 앱이 명시적으로 지원하는 iOS 13에서 앱 시작 자체를 깨뜨리는 문제**가 하나 남아 있어 최종 승인은 아직 못 합니다. 이 문제는 1차 코드(`useEffect` 안)에도 있었는데 1차 검토에서 놓쳤습니다. 이번 수정으로 앱 진입 모듈이 읽히는 시점으로 옮겨지면서 영향이 더 직접적이 됐습니다.

### P1: 병합 전 꼭 고칠 것 (1건)

**iOS 13 / Safari 13 이하에서 `MediaQueryList.addEventListener`가 없어 앱 전체가 흰 화면이 됨**
- 근거:
  - `vite.config.ts:12-16`: legacy 플러그인 `targets: ['ios >= 13']`, `modernTargets: '... safari>=12, ... iOS>=12'`. 주석에 "iOS 13 파싱" 대응까지 적혀 있어 iOS 13은 의도된 지원 대상입니다.
  - `appInstallState.ts:43`: `media.addEventListener('change', ...)`를 **모듈 최상위**에서 호출합니다. `MediaQueryList.addEventListener`는 Safari 14부터 있고, 13 이하에는 `addListener`만 있습니다. core-js 폴리필 대상도 아닙니다.
  - `main.tsx:3`: 이 모듈은 `App`보다 먼저 import됩니다. 모듈을 읽는 중에 TypeError가 나면 `ReactDOM.createRoot(...).render`까지 가지 못해 **모든 화면이 뜨지 않습니다**(배너만의 문제가 아님).
  - 기존 활성 코드에는 이런 호출이 없습니다. 유일한 사용처 `components/ui/use-mobile.ts:15`는 `sidebar.tsx`에서만 쓰이고 그 파일을 import하는 활성 화면이 없습니다. 따라서 **이번 변경이 새로 만드는 회귀**입니다.
- 수정 제안:
```ts
const onModeChange = () => { if (isAppWindow()) markAppInstalled(); };
if (typeof media.addEventListener === 'function') media.addEventListener('change', onModeChange);
else (media as MediaQueryList & { addListener?: (cb: () => void) => void }).addListener?.(onModeChange);
```
  모듈 최상위 초기화 전체(`matchMedia`, 리스너 등록)를 `try`로 감싸서, 설치 안내가 실패해도 앱 시작은 막지 않게 하기를 권합니다. 시험에도 `addEventListener`가 없는 `media` 경우를 하나 추가하세요.

### 1차 지적 반영 확인

| 1차 항목 | 반영 | 근거 |
|---|---|---|
| ① 인쇄에 배너 출력 | 해결 | `AppInstallBanner.tsx:30` `no-print`, `AppInstallBanner.css:45` `@media print { display:none !important }`. `display:none`이라 `PDFPreviewModal`의 `visibility` 방식에서도 자리가 남지 않음. 실제 인쇄 출력은 미실행 |
| ② sticky가 머리줄을 가림 | 해결 | `css:3` `position: relative`, z-index 없음. 복제 화면 360px에서 600px 내린 뒤 모의 전자소송 경고 자리의 맨 위 요소가 경고 자신임을 확인 |
| ③ 360px 점유 | 해결 | 접힘 **79px**(740 높이의 10.7%, 1차 140.5px), 펼침 252.5px(1차 314px). 화면을 내리면 함께 사라짐. 320px에서도 가로 넘침 없음 |
| ④ 설치 표시 저장 | 해결(한계 유지) | `appInstallState.ts:14-23, 25-29, 35-41`. 새 설치 제안이 오면 표시를 지우는 처리도 맞음 |
| ⑤ 이벤트 조기 수신 | 해결 | 모듈 최상위 등록(`:35-45`), `main.tsx:3`에서 `App`보다 먼저 import |
| ⑥ 수락 직후 숨김 | 해결 | `AppInstallBanner.tsx:19`. 이어지는 `consumeInstallEvent`는 이미 비워진 상태라 아무 일도 하지 않음 |
| 안전영역 좌우, `aria-controls` | 해결 | `css:4`, `tsx:37` |
| macOS Safari 안내 | 해결 | `tsx:11, 44-45`. iPadOS는 `ios`가 먼저 판정돼 영향 없음 |
| 컴퓨터용 Firefox | 미반영(한계로 유지) | 설치할 수 없는 브라우저에서 배너가 계속 뜸. 막는 수준 아님 |

### P2: 병합 전 확인 권장 (막는 수준 아님)
- **새 시험이 CI에서 돌지 않음.** `package.json`에 실행 스크립트가 없고, PR 워크플로(`.github/workflows/firebase-hosting-pull-request.yml:51-53`)는 `test:ai-import`, `test:export-modal`, `build`만 실행합니다. 지금은 손으로 돌릴 때만 검사됩니다. 저는 `node --import tsx --test test/appInstallState.test.mjs`로 1건 통과를 확인했습니다.
- **배너가 문서 흐름에 들어가 높이 79px만큼 전체가 밀림.** 화면 높이(`h-screen`/`100vh`)를 쓰는 화면에 이 높이가 더해집니다. 점검 대상 중 `RecordPage`, `SayuPage`, `SettingsPage`, `LoginPage`, `AuthCallbackPage`, `LandingPage`, `HomePageV2`에 해당 코드가 있습니다. 아래쪽 입력창이나 버튼이 처음에 화면 밖에 걸치는지 실제 화면 확인이 필요합니다. 버그로 확인된 것은 아닙니다.

### P3: 작은 지적
- `MergeViewerPage.tsx:710-716`의 고정 뷰어(`top:56px`)가 배너 아래쪽 약 23px를 덮어 버튼 하단이 몇 px 겹칩니다. 1차보다 크게 줄었고 기능에는 영향 없습니다.
- 설치 제안 이벤트를 보내지 않는 브라우저에서는, 앱을 지운 뒤에도 설치 표시가 지워지지 않아 배너가 다시 나오지 않을 수 있습니다. 일반 탭의 설치 여부 한계와 같은 성격입니다.
- **커밋 주의(1차와 같음):** `frontend/node_modules` 심볼릭 링크가 아직 추적되지 않은 파일로 잡힙니다. 파일을 지정해서 추가하세요.

### 유지되는 한계 (요청대로 판정에 반영하지 않음)
- 실제 iOS 홈 화면 설치는 미검증입니다. iOS 홈 화면 앱과 Safari 탭은 저장소가 분리돼, 설치 뒤에도 Safari 탭에는 배너가 남습니다. macOS Safari의 Dock 앱도 같습니다.
- Chrome과 Samsung Internet처럼 브라우저가 다르면 설치 표시가 공유되지 않습니다.

### 확인한 것
- `tsc --noEmit -p tsconfig.json`: 오류 0건. 새 파일 관련 오류 없음.
- 새 자동 시험: 1건 통과(취소 유지, 조기 제안, 표시 저장·삭제, 예전 이벤트가 새 제안을 지우지 못함, 저장소 차단).
- `npm run build`는 worktree에 `dist`가 생기므로 실행하지 않았습니다. 기장의 빌드 통과 보고에 기댑니다.

### 정책·규모
- 변경은 약 200줄이지만 모든 화면 맨 위에 보이는 새 기능이라는 성격은 같습니다. 대규모(새 기능·홈화면) 멈춤 조건이 그대로 적용되어, main 병합 전에 허대표님 승인이 필요합니다.
- Firestore 경로, Functions, 포도 로고·앱 아이콘 변경 없음.
- **다음 단계:** 위 P1 한 건을 고치고 `addEventListener`가 없는 경우의 시험을 추가하면, 그 부분만 확인하는 범위로 최종 승인할 수 있습니다.

> **Slack 기록용 확정 요약** — CC 독립 검토 2차(2026-12-03, `codex/persistent-install-guide`, HEAD `ac3c85da` 위 미커밋 변경): **수정 후 승인.** 1차 ①~⑥(인쇄 제외, sticky 제거, 360px 79px로 축소, 설치 표시 저장, 조기 수신, 수락 직후 숨김)은 반영 확인. 남은 P1 1건: `appInstallState.ts:43`의 `MediaQueryList.addEventListener`가 지원 대상인 iOS 13(`vite.config.ts` legacy `ios >= 13`)에 없어 앱 진입 모듈이 실패해 전 화면이 뜨지 않음(1차에서 놓친 항목) → `addListener` 대체와 try 보호, 시험 추가. P2: 새 시험 CI 미연결, 79px 문서 흐름 추가에 따른 화면 높이 페이지 확인. `tsc` 오류 0, 새 시험 1건 통과. main 병합 전 허대표님 승인 필요. Slack 게시·배포 없음.

이 결과 원문은 `docs/reviews/2026-12-03-install-banner-cc-review-2.md`에 저장했습니다(기존 문서는 수정하지 않음).
````
