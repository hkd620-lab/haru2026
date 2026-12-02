# 설치 안내 배너 — CC 독립 검토 6차(5차 P1 4줄 재검토) 원문

- 검토자: Claude Code(데스크톱 CC, 독립 검토 역할). 구현·수정 미참여.
- 검토 시각: 2026-12-03 KST 오전, 5차 이후 같은 세션에서 수행. 대상 확인 시각 08:42 KST.
- 기준 원문: `docs/reviews/2026-12-03-install-banner-cc-review-5.md`(SHA-256 `5c999ca93e02b2464b51a4de12eb10a3155745355a0b135fdc269e1462060deb`, 변경 없음).
- 대상: `/private/tmp/haru-persistent-install-guide`, 브랜치 `codex-persistent-install-guide-20261203`, HEAD `e6fb50f27c5327d8a0a302aa2955661dd2127a70`(PR #469 head와 같음, OPEN·MERGEABLE). 확인 시점 PR CI `build_and_preview`는 **pending**(`gh`로 읽기만 함).
- 5차 이후 커밋: `e6fb50f2`(안내 페이지 닫기 버튼이 앱 설치 안내를 가리지 않도록 수정). `git diff 7788d14d e6fb50f2`는 4파일 4줄(+4/−4)뿐. HEAD 기준 SHA-256:
  - `frontend/src/app/pages/TermsPage.tsx` `3163445f0866302b5429e4eccac8313c8a6556a84fa5e05120e1389239b9a7a6`
  - `frontend/src/app/pages/PrivacyPage.tsx` `295d67164a3018c3fc3af2713c87dd8d94435fe1ffc08a60f0b2b7d81fddaf23`
  - `frontend/src/app/pages/RefundPage.tsx` `80dcde40f6e1f86719f82be737d22779b4574ced58c380c0aec966a79c1f3f17`
  - `frontend/src/app/pages/BusinessInfoPage.tsx` `c5ae593ad694a28f24894556266f22c45f29d317a5cf6ab4dddaa637c2587d60`
- 이전 원문 보존 확인: CC 1~3차(`a767ce18…`, `c80e286a…`, `2d66fd94…`, 커밋됨), 4·5차(`58e774c0…`, `5c999ca9…`, 커밋되지 않음) 변경 없음.
- 검토 중 코드 수정·커밋·push·병합·배포·Slack 게시 없음. 측정은 세션 임시 폴더의 복제 HTML(HEAD의 CSS, 같은 높이 계산식, 닫기 버튼에 같은 `calc`)로 수행. `npm run build`는 worktree에 `dist`가 생겨 실행하지 않음. 이 문서는 커밋되지 않은 새 파일로 남음. 최종 답변 끝의 이 문서 저장 확인 줄은 이 문서 자신에 포함할 수 없어 빠져 있음.

---

## 1. 요청 원문

> 마지막4줄 재검토 요청: 최신 HEAD e6fb50f2. 이전5차 질문·판정 원문 docs/reviews/2026-12-03-install-banner-cc-review-5.md 를 기준으로 그 지적만 확인해주세요. TermsPage:133, PrivacyPage:91, RefundPage:58, BusinessInfoPage:43의 top을 모두 calc(16px + var(--haru-install-banner-height,0px))로 바꾸었습니다. 7788d14d..e6fb50f2 diff는 이4파일4줄뿐이고 다른 코드는 그대로입니다. 정책 본문이나 동작 변경 없음. 최신 웹 빌드 통과. 상태시험3건은 직전 코드를 유지합니다. 사용자 승인은 앞서 전달한 그대로 유지됩니다. 이4줄의 지적 해결 여부와 승인/수정 후 승인/재설계만 판단하고, 질문·결과 원문·시각·SHA를 새 docs/reviews/2026-12-03-install-banner-cc-review-6.md에 보존해주세요. 기존원문 수정금지, 코드수정금지, Slack·병합·배포금지.

## 2. 결과 원문

````markdown
## 6차 판정: 승인 (CC 독립 검토 기준)

5차 P1(약관·개인정보·환불·사업자정보 화면의 고정 닫기 버튼이 설치 버튼을 덮음)이 해결됐습니다. 남은 P1은 없습니다.

### 4줄 확인
- `git diff 7788d14d e6fb50f2`는 `TermsPage.tsx:133`, `PrivacyPage.tsx:91`, `RefundPage.tsx:58`, `BusinessInfoPage.tsx:43`의 4줄뿐입니다.
- 각 줄에서 바뀐 것은 `top: '16px'` → `top: 'calc(16px + var(--haru-install-banner-height, 0px))'` 하나입니다. `right`, 크기, `zIndex`, `onClick`, 약관 본문은 그대로입니다.
- 변수가 없으면 이전과 같은 16px이고, `PageHeaderActions`(5차 확인)와 같은 방식입니다.
- 360×740 복제 실측(같은 높이 계산식):

| 상태 | 닫기 버튼 위치 | 결과 |
|---|---|---|
| 접힘 | y 95~131 | 설치 버튼(y 14~62)과 겹침 0. 5차의 1,296px² 겹침이 사라짐 |
| 접힘, 설치 버튼 오른쪽 끝 누름 | 끝에서 10px·2px 지점 모두 설치 버튼이 잡힘 | 5차에서는 10px 지점이 닫기 버튼이었음 |
| 펼침 | top 268.5px | 겹침 0 |
| 40px 내림 | top 228.5px | 배너 하단(212.5)을 따라 움직임 |
| 600px 내림 | top 16px | 원래 위치 |

### 실행한 확인
- 상태 시험 3건 통과, 타입 검사(`tsc --noEmit`) 오류 0건.
- PR #469는 읽기만 했습니다: head `e6fb50f2`, OPEN·MERGEABLE. **확인 시점 CI `build_and_preview`는 pending**이었습니다. 웹 빌드 통과는 기장 보고에 기댑니다.

### 남은 것 (막는 수준 아님, 5차 P3 그대로)
- 스크롤마다 같은 값으로 CSS 변수를 다시 씀.
- 새 시험 CI 미연결, 실기기 확인(iOS 13, 홈 화면 설치, Samsung Internet, 카카오톡 인앱), 기장 검증 문서 갱신.
- 4·5·6차 CC 기록이 커밋되지 않음.

### 정책
- 판정은 **승인**(8.1절 판정①)입니다.
- 허대표님이 승인한 조건은 "필수 검토·CI 통과 후 병합·배포"입니다. 이 승인으로 CC 검토 조건은 충족됩니다. CI는 확인 시점에 아직 진행 중이었으므로, 병합 전에 `e6fb50f2`의 CI 통과를 확인해야 합니다.
- 병합·배포는 기장 담당이며, 저는 하지 않았습니다.

> **Slack 기록용 확정 요약** — CC 독립 검토 6차(2026-12-03, PR #469, HEAD `e6fb50f2`): **승인.** 5차 P1 해결: `/terms`·`/privacy`·`/refund`·`/business-info` 고정 닫기 버튼 `top`을 `calc(16px + var(--haru-install-banner-height, 0px))`로 변경(4파일 4줄, 다른 변경 없음). 360px 실측 접힘 닫기 버튼 y 95~131 겹침 0, 설치 버튼 오른쪽 끝 누름도 설치 버튼, 펼침 268.5, 스크롤 시 배너 하단 추적, 끝까지 내리면 16. 상태 시험 3건, `tsc` 0. 확인 시점 PR CI `build_and_preview` pending → 병합 전 통과 확인 필요. 남은 P3: 스크롤 재기록 최적화, CI 시험 연결, 실기기 확인, 4~6차 기록 커밋. 병합·배포는 기장 담당이며 CC는 하지 않음. Slack 게시 없음.

이 결과 원문은 `docs/reviews/2026-12-03-install-banner-cc-review-6.md`에 저장했습니다(커밋되지 않은 새 파일, 기존 원문은 수정하지 않음).
````
