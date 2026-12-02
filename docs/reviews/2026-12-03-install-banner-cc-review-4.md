# 설치 안내 배너 — CC 독립 검토 4차(PR #469 후속) 원문

- 검토자: Claude Code(데스크톱 CC, 독립 검토 역할). 구현·수정 미참여.
- 검토 시각: 2026-12-03 KST 오전, 3차 기록 이후 같은 세션에서 수행. 대상 확인 시각 08:35 KST.
- 대상: `/private/tmp/haru-persistent-install-guide`, 브랜치 `codex-persistent-install-guide-20261203`, HEAD `419fa13170fa97b94d791d61ad0b37781895aad6`(PR #469 head와 같음, OPEN·MERGEABLE, `build_and_preview`·`Deploy Preview` 통과를 `gh`로 읽기만 함).
- 커밋: `023f95f1`(3차 승인 내용), `419fa131`(모아보기 뷰어 높이 반영).
- 3차 이후 변경만 검토. HEAD 기준 SHA-256:
  - `frontend/src/app/components/AppInstallBanner.tsx` `960bd24dba097e0499d7894ea7289754bade57288f8450fea0023e91d4e60eca` (`023f95f1`에서는 3차 승인값 `4bb0ab4e…`)
  - `frontend/src/app/pages/MergeViewerPage.tsx` `af4fe2299c53f2ea8439f74a65c9f1ece825e74e254c0c2c69b89f56c897fd85`
  - `frontend/test/install-banner-preview/viewer.tsx` `b2a12edfa7b8d7be89068c22d37b070fc1982b5e8d53017a547c156f94011066`
  - `frontend/test/install-banner-preview/viewer.html` `1715431f4766aeb0159e0b472c1fd2f2826bd0c15fd3924b4fad002a0eafde5c`
  - `docs/reviews/2026-12-03-install-banner-validation-2.md` `50d45a73573dbf51e354a1f93250341edc44ef4cc59c97b4d5f4f43d4dd7dac2`
  - 3차와 같음 확인: `appInstallState.ts` `18d6b3b4…`, `appInstallState.test.mjs` `dc1b091c…`, `AppInstallBanner.css` `9ac30c7b…`, `preview.tsx` `a77b7857…`, `index.html` `37ad9922…`, `main.tsx` 변경분 `f547b595…`, CC 1~3차 기록 `a767ce18…`/`c80e286a…`/`2d66fd94…`.
- 검토 중 코드 수정·커밋·push·병합·배포·Slack 게시 없음. 측정은 세션 임시 폴더의 복제 HTML(HEAD의 CSS 사용)로 수행. `npm run build`는 worktree에 `dist`가 생겨 실행하지 않음. 이 문서는 커밋되지 않은 새 파일로 남음. 최종 답변 끝의 이 문서 저장 확인 줄은 이 문서 자신에 포함할 수 없어 빠져 있음.

---

## 1. 요청 원문

> PR #469 후속 독립 검토 요청입니다. 허대표님이 필수 검토·CI 통과 후 커밋·push·main 병합·웹 배포를 승인했습니다. 원격 codex 브랜치명 충돌로 작업 브랜치는 codex-persistent-install-guide-20261203로 변경했고 worktree는 /private/tmp/haru-persistent-install-guide 입니다. 최신 검토 대상 HEAD 419fa131 입니다. 이전 1~3차 검토 원문을 유지하며 3차 승인 이후 변경만 검토해주세요. Codex 리뷰 https://github.com/hkd620-lab/haru2026/pull/469#discussion_r4777641332 의 원문: Account for the fixed merge viewer when placing the banner. When an uninstalled user opens a populated /merge-viewer and expands 설치 방법 보기, the installation instructions are hidden behind the viewer. MergeViewerPage.tsx:710–716 positions the opaque viewer at top:56px with zIndex:40, while this new sibling banner remains in normal flow without a stacking level. On mobile, even the collapsed banner extends below that offset, and the expanded guide is covered entirely. Integrate the banner height with the viewer layout, or exclude the banner from this full-screen route, so the installation instructions remain usable. 기장은 이를 수용했습니다. 수정: AppInstallBanner useLayoutEffect에서 실제 높이를 --haru-install-banner-height에 기록하고 ResizeObserver가 있으면 관찰, 없으면 resize 이벤트와 상태 변경 시 재측정. cleanup에서 해제. MergeViewerPage fixed top은 calc(56px + var(--haru-install-banner-height,0px))로 변경. 실제 MergeViewerPage를 합성 기록과 렌더링하는 viewer.html/tsx 시험 추가. 360px에서 펼친 안내 bottom252.5, viewer top308.5, 겹침 없음·가로 넘침 없음 확인. npm run build 및 상태 회귀시험3건 통과. 이전 원문·판정과 이 반영을 함께 확인하고 승인/수정 후 승인/재설계 판정을 주세요. 코드 수정 금지, 결과와 질문 원문·시각·대상 SHA는 새 docs/reviews/2026-12-03-install-banner-cc-review-4.md에 보존해주세요. Slack 게시·병합·배포는 하지 마세요.

## 2. 결과 원문

````markdown
## 4차 판정: 승인 (CC 독립 검토 기준)

3차 승인 이후 바뀐 것은 `AppInstallBanner.tsx`(높이 기록), `MergeViewerPage.tsx` 한 줄, 확인용 `viewer.html/tsx`, 기장 검증 문서뿐입니다. 상태 모듈·시험·CSS·`main.tsx`·CC 1~3차 기록은 3차와 SHA-256이 같습니다. `023f95f1`의 배너 컴포넌트도 3차 승인값(`4bb0ab4e…`)과 같습니다. Codex 지적(모아보기 뷰어가 설치 안내를 덮음)은 해결됐고, 막는 문제는 없습니다. 아래 P3는 병합 뒤 후속으로 처리해도 됩니다.

### Codex 지적 해결 확인
- `AppInstallBanner.tsx:9-22`:
  - `useLayoutEffect`가 배너 실제 높이를 `--haru-install-banner-height`에 기록합니다. `ResizeObserver`가 있으면 크기 변화를 관찰하고, 없으면 `resize` 이벤트와 상태 변화(`installed`, `showGuide`, `installEvent`, `busy`) 때 다시 잽니다.
  - 정리 단계에서 관찰·이벤트를 해제하고 변수를 지웁니다. 설치되어 `null`을 그릴 때는 ref가 비어 `0px`가 됩니다.
  - CSS(`display-mode: standalone`)로만 숨겨진 경우도 높이 0으로 재므로 맞습니다.
  - 의존성이 바뀌면 정리와 재설정이 같은 레이아웃 단계에서 이어져, 화면에 0px가 그려지는 순간이 없습니다.
- `MergeViewerPage.tsx:712`: `top: calc(56px + var(--haru-install-banner-height, 0px))`. 변수가 없으면 이전과 같은 56px입니다. 이 변수를 쓰는 곳은 여기뿐이라 다른 화면 영향은 없습니다.
- 복제 화면 360×740 실측(App `min-h-screen`, 뷰어 `bottom:64px`·`z-index:40` 재현):
  - 펼침: 배너 하단 252.5px / 뷰어 상단 308.5px. 겹침이 없어 기장 수치와 같습니다.
  - 접힘: 79px / 135px, 뷰어 높이 541px.
  - 가로 넘침 없음.
- 활성 경로 중 고정된 머리줄·패널은 1차에서 확인한 대로 이 뷰어뿐입니다(TopBar는 미사용). 이번 수정으로 해당 겹침 지점이 모두 정리됐습니다.

### 실행한 확인
- `node --import tsx --test test/appInstallState.test.mjs`: 3건 통과.
- `tsc --noEmit -p tsconfig.json`: 오류 0건.
- PR #469(읽기만 함): head `419fa131`, OPEN·MERGEABLE, `build_and_preview`·`Deploy Preview` 통과.
- `frontend/node_modules` 링크는 커밋되지 않았습니다(`git ls-files` 0건). 1차부터 남아 있던 커밋 주의는 해소됐습니다.
- `npm run build`는 직접 실행하지 않았습니다. CI `build_and_preview` 통과와 기장 보고로 확인합니다.

### P3: 병합 뒤 후속 가능 (막는 수준 아님)
- **문서를 내리면 뷰어 위에 빈 띠가 생김.** App이 `min-h-screen`이고 그 위에 배너가 더해져 문서가 배너 높이만큼 스크롤됩니다. 뷰어 안쪽을 끝까지 내려 스크롤이 문서로 넘어가면 배너는 위로 사라집니다. 그런데 뷰어 상단은 `56px + 배너 높이`에 그대로 남습니다. 복제 실측에서 펼친 상태로 253px 내리면 위쪽 308.5px가 빈 App 배경이었습니다(접힘이면 약 135px).
  - 겹침은 없고, 다시 올리면 안내가 그대로 보여 사용 문제는 아닙니다. 이전 56px 빈 띠가 배너 높이만큼 커지는 외관 문제입니다.
  - 필요하면 높이 대신 배너의 화면상 하단 `max(0, rect.bottom)`을 스크롤 때 다시 재서 쓰거나, 뷰어 스크롤 영역에 `overscroll-behavior: contain`을 주는 방법이 있습니다.
- **`ResizeObserver`가 없는 iOS 13.0~13.3:** 웹폰트가 늦게 로드돼 배너 높이가 바뀌면, 다음 `resize`나 상태 변화 전까지 몇 px 어긋날 수 있습니다.
- **기장 검증 문서가 현재 상태와 맞지 않음:** `docs/reviews/2026-12-03-install-banner-validation-2.md`(`023f95f1`에 커밋)가 옛 브랜치명 `codex/persistent-install-guide`, "커밋·push·PR·병합·운영 배포 없음", "Codex PR 검토와 CI는 아직 없음"으로 적혀 있습니다. 모아보기 뷰어 수정과 `viewer.html/tsx` 시험도 빠져 있습니다. 기록용으로 갱신을 권합니다.
- **2·3차에서 남긴 확인 그대로:** 새 시험이 CI에 연결되지 않았습니다(`viewer.html/tsx`도 손으로 여는 확인 페이지). 배너 79px가 더해지는 화면 높이 페이지의 실제 화면 확인, iOS 13·홈 화면 설치·Samsung Internet·카카오톡 인앱 실기기 확인도 남아 있습니다.

### 정책
- 코드 검토 판정은 **승인**(8.1절 판정①)입니다.
- 허대표님이 "필수 검토·CI 통과 후 커밋·push·main 병합·웹 배포"를 승인하셨다고 전달받았습니다. 이 검토 승인과 CI 통과로 그 조건 중 CC 검토 부분이 충족됩니다. 병합·배포 실행은 기장 담당이며, CC는 하지 않았습니다.
- Firestore 경로, Functions, 포도 로고·앱 아이콘은 바뀌지 않았습니다.

> **Slack 기록용 확정 요약** — CC 독립 검토 4차(2026-12-03, PR #469, `codex-persistent-install-guide-20261203` HEAD `419fa131`): **승인.** Codex 지적(모아보기 뷰어가 설치 안내를 덮음) 해결 확인: 배너 높이를 `--haru-install-banner-height`로 기록(ResizeObserver 또는 resize·상태 변화 시 재측정, 정리 시 해제), 뷰어 `top: calc(56px + var(...))`. 360px 복제 실측 펼침 252.5/308.5, 접힘 79/135, 겹침·가로 넘침 없음. 3차 이후 다른 파일 변경 없음(SHA 대조). 상태 시험 3건 통과, `tsc` 오류 0, PR CI 통과. P3 후속: 문서 스크롤 시 뷰어 위 빈 띠 확대, RO 없는 iOS 13.0~13.3 미세 어긋남, 기장 검증 문서 갱신, 새 시험 CI 미연결, 실기기 확인. 병합·배포는 기장 담당이며 CC는 하지 않음. Slack 게시 없음.

이 결과 원문은 `docs/reviews/2026-12-03-install-banner-cc-review-4.md`에 저장했습니다(커밋되지 않은 새 파일, 기존 원문은 수정하지 않음).
````
