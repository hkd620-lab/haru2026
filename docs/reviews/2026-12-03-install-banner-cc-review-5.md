# 설치 안내 배너 — CC 독립 검토 5차(PR #469, Codex 2차 지적 후속) 원문

- 검토자: Claude Code(데스크톱 CC, 독립 검토 역할). 구현·수정 미참여.
- 검토 시각: 2026-12-03 KST 오전, 4차 이후 같은 세션에서 수행. 대상 확인 시각 08:40 KST.
- 대상: `/private/tmp/haru-persistent-install-guide`, 브랜치 `codex-persistent-install-guide-20261203`, HEAD `7788d14dec844fbc1d62d1bcf6b07d29b57bc00e`(PR #469 head와 같음, OPEN·MERGEABLE, `build_and_preview`·`Deploy Preview` 통과를 `gh`로 읽기만 함).
- 4차 이후 커밋: `7788d14d`(설치 안내와 고정 이동 버튼의 겹침 및 스크롤 여백 수정). 변경 3파일, HEAD 기준 SHA-256:
  - `frontend/src/app/components/AppInstallBanner.tsx` `f1828e5f7a24d0cbc91ac76593ad994cbdf75ce936f5c23784341e101fbb1464`
  - `frontend/src/app/components/PageHeaderActions.tsx` `03198db360f933dd8a1aeaa2d25be3dfa9f5b4e3238c00babb282e6fbd55296f`
  - `frontend/test/install-banner-preview/viewer.tsx` `78e84a57aa11d651f995b67881bc8b5c13e42838e70da041c6709f46431ce817`
- 이전 원문 보존 확인: CC 1~3차 기록(`a767ce18…`, `c80e286a…`, `2d66fd94…`, 커밋됨), 4차 기록(`58e774c0…`, 커밋되지 않은 새 파일로 남아 있음) 모두 변경 없음.
- 검토 중 코드 수정·커밋·push·병합·배포·Slack 게시 없음. 측정은 세션 임시 폴더의 복제 HTML(HEAD의 CSS, 같은 높이 계산식)로 수행. `npm run build`는 worktree에 `dist`가 생겨 실행하지 않음. 이 문서는 커밋되지 않은 새 파일로 남음. 최종 답변 끝의 이 문서 저장 확인 줄은 이 문서 자신에 포함할 수 없어 빠져 있음.

---

## 1. 요청 원문

> PR469 최신 HEAD 7788d14d 후속 검토 요청. 이전4차 원문 docs/reviews/2026-12-03-install-banner-cc-review-4.md와 앞선 원문 모두 유지하세요. 4차 승인 이후 Codex 2차 지적(https://github.com/hkd620-lab/haru2026/pull/469#discussion_r4777678197) 원문: 설치 배너와 고정 페이지 이동 버튼의 겹침을 해소하세요. 미설치 사용자가 모바일 너비에서 /record나 /sayu를 열면 설치 버튼 위에 기존 뒤로가기·닫기 버튼이 겹칩니다. 두 페이지가 사용하는 PageHeaderActions.tsx:33–36은 여전히 position:fixed, top:12, right:12, zIndex:100으로 배치되므로 정상 문서 흐름에 배너를 추가해도 내려가지 않습니다. 360px 화면에서는 이 영역이 배너 오른쪽 설치 버튼과 겹쳐 안내를 가리고, 설치하려는 터치가 페이지 이동으로 처리될 수 있습니다. 모아보기 뷰어뿐 아니라 공통 페이지 이동 버튼에도 배너 높이를 반영하거나 별도의 겹치지 않는 공간을 확보해야 합니다. 기장은 수용했습니다. 반영: PageHeaderActions top을 calc(12px + var(--haru-install-banner-height,0px))로 변경. 배너 높이 변수는 전체높이가 아닌 화면에 보이는 높이 max(0,min(rect.height,rect.bottom))로 계산하며 passive scroll/resize/ResizeObserver/상태 변경에서 재측정, document.fonts.ready 후에도 갱신하고 cleanup을 합니다. 4차 지적의 스크롤 빈띠·구형iOS 늦은 폰트 문제도 함께 반영. 실제 컴포넌트 시험 fixture에 min-h-screen 및 ?actions 모드 추가. 최신 서버 재시작 후 360px 실측 펼침 bannerBottom252.5/버튼top264.5, 문서 스크롤 후 변수0/버튼top12; 실제 MergeViewer 스크롤 후 배너bottom-0.5/뷰어top56 확인. build·상태회귀시험3건 통과. 4차 원문의 고정 머리줄이 뷰어뿐이라는 단정은 PageHeaderActions 누락이므로 5차 기록에서 명시 정정하되 옛 원문은 수정하지 마세요. 변경3파일만 검토하고 승인/수정 후 승인/재설계 판정을 답해주세요. 코드수정 금지. 질문·결과 원문·시각·SHA는 새 docs/reviews/2026-12-03-install-banner-cc-review-5.md에 보존. Slack·병합·배포는 하지 마세요.

## 2. 결과 원문

````markdown
## 5차 판정: 수정 후 승인. 같은 종류의 겹침 1건(약관·개인정보 등 4개 화면의 닫기 버튼)이 남아 있습니다

변경된 3파일은 의도대로 동작하고, Codex 2차 지적(`PageHeaderActions` 겹침)과 4차 P3(스크롤 빈 띠, 늦은 웹폰트)는 해결됐습니다. 다만 4차 단정을 정정하려고 화면에 고정된 요소를 다시 전수 확인했더니, **같은 종류의 겹침이 활성 화면 4곳에 더 있었습니다.** 그래서 이번 판정은 승인이 아니라 수정 후 승인입니다. 이 4곳은 이번 변경 3파일 밖이지만, Codex가 지적한 문제와 원인·증상이 같아 함께 보고합니다.

### 4차 기록 정정
4차 원문의 "활성 화면 중 화면에 고정된 뷰어나 머리줄은 이 뷰어 하나뿐"이라는 단정은 틀렸습니다. 1차 검색이 `top: 0`, `fixed top-0`만 찾고 `top: 12`·`top: '16px'` 같은 값을 놓쳤기 때문입니다. 놓친 것은 다음 두 가지입니다.
- `PageHeaderActions.tsx`(`position:fixed; top:12; right:12; zIndex:100`): `RecordPage`, `SayuPage`를 포함한 34개 화면이 씁니다. Codex 2차 지적 대상이며 이번에 해결됐습니다.
- 약관·개인정보·환불·사업자정보 화면의 닫기 버튼(`top:'16px'; right:'16px'; zIndex:1000`): 아래 P1입니다.

4차 원문은 정책대로 수정하지 않았습니다.

### P1: 병합 전 고칠 것 (1건)
**`/terms`, `/privacy`, `/refund`, `/business-info`의 고정 닫기 버튼이 설치 버튼 오른쪽을 덮음**
- 위치: `TermsPage.tsx:133`, `PrivacyPage.tsx:91`, `RefundPage.tsx:58`, `BusinessInfoPage.tsx:43`. 모두 `App.tsx:322-325`(그리고 `PublicLegalBoundary`)에 연결된 활성 경로이고, 배너는 `main.tsx`에서 모든 경로 위에 그려집니다.
- 360×740 복제 실측(접힌 배너):
  - 설치 버튼은 x 240~344, y 14~62입니다.
  - 닫기 버튼(x 308~344, y 16~52)이 **통째로 설치 버튼 안에** 들어가 있습니다. 겹친 면적은 36×36 = 1,296px²입니다.
  - 설치 버튼 가운데를 누르면 설치 버튼이 잡히지만, 오른쪽 10px 지점을 누르면 닫기 버튼(`zIndex:1000`)이 잡힙니다.
  - 결과적으로 설치하려고 누른 것이 "닫기"로 처리돼 다른 화면으로 이동할 수 있습니다. Codex 2차 지적과 같은 증상입니다.
- 이 화면들은 로그인 전 사용자(`AuthContext.tsx:340, 352`의 링크 등)도 여는 곳이라, 설치 안내의 주 대상과 겹칩니다.
- 수정 제안: 4곳 모두 `top: 'calc(16px + var(--haru-install-banner-height, 0px))'`. `PageHeaderActions`와 같은 방식이며 한 줄씩입니다.

### 변경 3파일 확인
- **`PageHeaderActions.tsx:34`** `top: calc(12px + var(--haru-install-banner-height, 0px))`. 복제 실측:
  - 접힘: 버튼 묶음 y 91~127로, 설치 버튼(14~62)과 겹침 0.
  - 펼침: 264.5px(기장 수치와 같음).
  - 40px 내림: 변수 212.5px / 버튼 224.5px. 배너 하단을 따라 움직입니다.
  - 600px 내림: 변수 0px / 버튼 12px(원래 위치).
- **`AppInstallBanner.tsx:10-31`**:
  - 화면에 보이는 높이 `max(0, min(rect.height, rect.bottom))`를 씁니다. 그래서 4차 P3의 "문서를 내리면 뷰어 위 빈 띠" 문제가 사라집니다(기장 실측 뷰어 top 56과 일치).
  - `scroll`은 passive로 등록하고 정리 단계에서 해제합니다.
  - `document.fonts?.ready`는 `active` 플래그로 정리 뒤 실행을 막습니다. iOS 13의 `ResizeObserver` 부재로 웹폰트가 늦게 적용될 때 생기던 어긋남도 이것으로 보완됩니다.
- **`viewer.tsx`**: `min-h-screen` 감싸기와 `?actions` 모드를 추가했습니다. 확인용 페이지이며 앱 번들에는 들어가지 않습니다(`tsconfig` include `src`, vite 진입점 아님).

### P3: 후속 가능
- 스크롤할 때마다 `document.documentElement`에 CSS 변수를 다시 씁니다. 배너가 이미 화면 밖이라 값이 0으로 같을 때도 매번 호출됩니다. 직전 값과 같으면 건너뛰는 확인을 넣으면 저사양 폰에서 스크롤 비용이 줄어듭니다.
- 4차에서 남긴 확인(새 시험 CI 미연결, 실기기 iOS 13·홈 화면 설치·Samsung Internet·카카오톡 인앱, 기장 검증 문서 갱신)은 그대로입니다.
- 4·5차 CC 기록은 아직 커밋되지 않은 파일입니다. 1~3차처럼 PR에 함께 보존하려면 기장이 커밋해야 합니다.

### 실행한 확인
- 상태 시험 3건 통과, `tsc --noEmit` 오류 0건.
- PR #469(읽기만 함): head `7788d14d`, OPEN·MERGEABLE, `build_and_preview`·`Deploy Preview` 통과.
- 화면 고정 요소 재검색 범위: inline `position:'fixed'` + `top` 값, Tailwind `fixed`+`top-*`, CSS 파일의 `position: fixed`.
  - 나머지는 전체 화면 덮개(`top:0; left:0; right:0; bottom:0` 또는 `inset:0`), 가운데 정렬 대화상자, 실행되지 않는 `TopBar`·`VaultPage`였습니다.
  - `LandingPage.tsx:372`는 로딩 중 전체 화면 덮개라 해당 없습니다.

### 정책
- 판정은 **수정 후 승인**(8.1절 판정①)입니다. 위 P1 4줄을 고치면, 그 4곳만 확인하는 범위로 승인할 수 있습니다.
- 허대표님이 승인한 조건은 "필수 검토·CI 통과 후 병합·배포"입니다. 이 P1이 남아 있는 동안은 CC 검토 조건이 충족되지 않은 것으로 봅니다.
- 병합·배포는 기장 담당이며, CC는 하지 않았습니다.

> **Slack 기록용 확정 요약** — CC 독립 검토 5차(2026-12-03, PR #469, HEAD `7788d14d`): **수정 후 승인.** Codex 2차 지적(`PageHeaderActions` 겹침)과 4차 P3(스크롤 빈 띠, 늦은 웹폰트) 해결 확인: 360px 실측 접힘 버튼 top 91 겹침 0, 펼침 264.5, 스크롤 시 배너 하단 추적, 끝까지 내리면 12. **4차 정정:** "고정 요소는 뷰어뿐"이라는 단정은 틀림(`PageHeaderActions` 34개 화면, 법률 4개 화면 닫기 버튼 누락). 남은 P1: `/terms`·`/privacy`·`/refund`·`/business-info`의 고정 닫기 버튼(top 16, right 16, z 1000)이 설치 버튼 오른쪽을 통째로 덮어, 오른쪽 누름이 닫기로 처리됨 → 4곳 `calc(16px + var(--haru-install-banner-height, 0px))`. P3: 스크롤마다 같은 값 재기록, 4·5차 기록 미커밋. 상태 시험 3건, `tsc` 0, PR CI 통과. 병합·배포는 기장 담당이며 CC는 하지 않음. Slack 게시 없음.

이 결과 원문은 `docs/reviews/2026-12-03-install-banner-cc-review-5.md`에 저장했습니다(커밋되지 않은 새 파일, 기존 원문은 수정하지 않음).
````
