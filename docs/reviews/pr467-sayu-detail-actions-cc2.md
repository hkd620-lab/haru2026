## PR #467 Claude Code 독립 검토 2

- 검토 대상: `17693f4d43fc6c8d1ed4da71f5cd1ed882f04a74`. 기준: `39a5a696`.
- 실행: 2026-12-02 UTC 08:10–08:11.

### 검토 요청 원문

PR #467, HEAD 17693f4d, base 39a5a696 독립 재검토. 파일, Git, GitHub 변경 금지. 이전 지적을 반영해 포털 콘텐츠에 no-print를 부여하고 회귀 정책 검사를 넣었습니다. 관련 테스트 15건 재실행 통과. 기존 인쇄 CSS가 포털에 적용되는지와 기존 동작 및 멈춤 조건을 점검해 한국어 승인/수정 후 승인/재설계 판정을 주세요.

아래는 이전 로컬 독립 검토 원문입니다.
## 판정: 수정 후 승인

메뉴 구성, 삭제 확인 흐름, 타임라인 특례는 이전과 같게 유지됩니다. 다만 **PDF 저장을 누르면 열려 있는 메뉴가 PDF에 같이 찍힐 가능성이 큽니다.** 이 한 건을 고치고 확인하면 승인입니다.

변경 파일: `frontend/src/app/components/SayuModal.tsx`, `frontend/test/sayuMobileReadingUx.policy.test.cjs` (+68 / −203). 브랜치 `codex/sayu-detail-actions`, 작업 트리 clean. 저는 아무것도 수정하지 않았습니다.

---

### 수정 필요: PDF 저장 시 메뉴가 출력물에 섞임

```tsx
// SayuModal.tsx:2405 부근
<DropdownMenuItem className="min-h-11" onSelect={handleSavePDF}>

// SayuModal.tsx:1042
const handleSavePDF = () => {
  document.title = `HARU_SAYU_${recordDate || 'sayu'}.pdf`;
  window.print();          // ← 기다리지 않고 즉시 호출
```

- Radix 메뉴 항목은 `onSelect`를 먼저 실행하고 그다음에 메뉴를 닫습니다. 그래서 `window.print()`가 실행되는 순간 메뉴는 아직 화면에 열려 있습니다.
- 메뉴는 body 바로 아래에 따로 붙고(`DropdownMenuContent` → `DropdownMenuPrimitive.Portal`), `.no-print` 클래스가 없습니다. 지금 있는 인쇄 CSS(`SayuModal.tsx:2165`의 `.no-print`·`.print-show`, `styles/index.css:20`)도 이 메뉴를 숨기지 않습니다.
- 결과적으로 PDF 첫 장 오른쪽 위에 메뉴 목록이 겹쳐 찍힐 수 있습니다. 예전에는 일반 버튼이라 이런 문제가 없었으므로 **이번 변경에서 생긴 회귀**입니다.
- 인쇄(`handlePrint`)는 화면을 두 번 그린 뒤 2초를 기다렸다가 인쇄하므로 그사이 메뉴가 닫힙니다. 영향은 PDF 저장에 집중됩니다. 이번 Chrome 320px 확인은 메뉴 목록과 삭제 핸들러 호출까지만이라 이 부분은 검증되지 않았습니다.

제안 (둘 중 하나, 가능하면 ①):
```css
/* ① SayuModal.tsx의 @media print 블록에 추가 */
[data-radix-popper-content-wrapper],
[data-slot="dropdown-menu-content"] { display: none !important; }
```
```tsx
// ② 메뉴가 닫힌 다음에 인쇄
onSelect={() => setTimeout(handleSavePDF, 0)}
```
수정 후 Chrome 인쇄 미리보기 또는 헤드리스 `--print-to-pdf`로, 메뉴에서 PDF 저장을 고른 출력물에 메뉴가 없는지 확인해 주세요.

---

### 확인 결과 (문제 없음)

| 항목 | 근거 |
|---|---|
| 헤더 배치 | 제목 영역은 `minWidth:0` + `overflowWrap:'anywhere'`, 버튼 영역은 `shrink-0`에 44px 버튼 2개뿐입니다. 320px에서도 두 버튼은 줄어들지 않고 제목만 줄바꿈되며, 이전 PR의 세로 배치 CSS 제거도 맞습니다. 데스크톱도 동일하게 메뉴로 묶입니다. 의도된 변경으로 보지만 데스크톱에서는 한 번 더 눌러야 합니다. |
| 메뉴가 화면에 뜨는 순서 | 바탕 오버레이 1000 < 메뉴 1100 < 삭제 확인창 2000 < 타임라인 문서 2100 순서라 가려지지 않습니다. |
| 메뉴 클릭이 모달 닫기로 번지는지 | 메뉴 클릭 이벤트는 React 구조상 `sayu-modal-inner`의 `stopPropagation`(:2351)에서 멈춥니다. 메뉴가 열려 있을 때 바깥을 누르면 메뉴만 닫히고 모달은 그대로입니다. |
| 키보드 | 모달 전체에 걸린 Escape 처리가 없고(:295, :2036은 입력칸 전용), Escape는 메뉴만 닫습니다. 메뉴 버튼과 닫기 버튼에 `aria-label`이 생겼고 `type="button"`도 추가되어 접근성이 좋아졌습니다. |
| 복사 | 클릭 직후 실행되는 흐름이라 브라우저의 클립보드 권한 조건을 계속 만족합니다. 핸들러는 그대로입니다. |
| 타임라인 특례 | 타임라인은 텍스트 복사(사진 URL 제외 핸들러)와 문서 보기만 남고, 사진이 0장이면 문서 보기가 비활성화되며, 삭제 메뉴는 없습니다. 모두 이전과 같습니다. |
| EPUB | 비구독자 안내·이동, 저장 중 비활성화, 잠금 표시가 유지됩니다. |
| 삭제 | 노출 조건(`formatKey && recordDate && !isGrowthTimeline`)이 같고, 메뉴에서 고르면 확인창만 열립니다. 삭제는 기존 `handleDeleteFormat`이 확인창에서만 실행합니다. 구분선 아래 빨간 글씨로 분리되어 잘못 누를 위험도 줄었습니다. |
| 보안·데이터 | 저장 경로, 권한, 서버 코드에는 변경이 없습니다. |

### 참고 (막는 사항 아님)
- `<Lock aria-label=...>`: role 없는 svg의 aria-label은 화면낭독기에서 무시될 수 있습니다. 숨김 텍스트 "(구독 전용)"이 더 확실합니다.
- 삭제 확인창에 `role="dialog"`와 포커스 가두기가 없는 점은 기존부터 있던 문제입니다.
- 정책 테스트는 코드 문자열만 비교하므로, 위 PDF 문제 같은 실제 동작은 잡지 못합니다.

### 작업 규모와 멈춤 조건
- 컴포넌트 하나를 고친 중규모 작업입니다. 모델 교체, 라우터, 새 기능, 커밋 메시지와 실제 변경의 불일치 같은 멈춤 조건에는 해당하지 않습니다.
- 운영 배포는 이미 승인되었으므로, **PDF 저장 수정과 출력물 확인 뒤** 기존 흐름(PR → preview → merge)대로 진행하면 됩니다.

**Slack 기록용 확정 요약:** 67acd1e9 독립 검토(CC) — 수정 후 승인. 메뉴에서 PDF 저장 시 열린 메뉴가 출력물에 섞이는 회귀 1건(인쇄 CSS로 메뉴 숨김 또는 메뉴 닫힘 뒤 인쇄 필요, 수정 후 PDF 출력 확인). 헤더 배치, 접근성, 복사/EPUB/인쇄, 타임라인 특례, 삭제 확인 흐름·범위는 문제 없음. 저는 Slack에 접근하지 않았으므로 게시는 기장이 해 주세요.

아래는 GitHub CC 검토 원문입니다.
## 독립 검토 (CC) — HEAD `67acd1e9`

**요약:** 병합을 막는 보안·데이터 손실 문제는 없습니다. 수정을 권하는 사항 1건(중)과 참고 1건이 있습니다.

### [중] 메뉴에서 'PDF 저장'을 누르면 열린 더보기 메뉴가 PDF에 함께 찍힐 수 있음
- 위치: `frontend/src/app/components/SayuModal.tsx:2408` (`onSelect={handleSavePDF}`), `handleSavePDF` `SayuModal.tsx:1042-1049`
- 근거: Radix `DropdownMenu.Item`은 `onSelect` 처리기를 먼저 동기로 실행하고, 그 처리기가 반환된 **뒤에** 메뉴를 닫습니다. `handleSavePDF`는 `window.print()`를 바로(동기로) 호출하므로, 인쇄 대화상자가 뜨는 시점에는 메뉴가 아직 열려 있습니다.
- 메뉴 내용은 `DropdownMenuContent`가 Portal로 `body`에 직접 렌더링합니다(`ui/dropdown-menu.tsx`). 그래서 `.no-print`가 붙은 모달 오버레이 밖에 있고, `@media print` 숨김 규칙(`SayuModal.tsx:2165-2176`, `styles/index.css:20-24`)에 걸리지 않습니다. Radix popper 래퍼는 `position: fixed`라서 Chrome 인쇄에서는 페이지마다 반복해 찍힐 수도 있습니다.
- 기존에는 헤더 버튼이라 이런 문제가 없었습니다. `handlePrint`는 rAF와 2초 지연 뒤에 인쇄하므로 영향이 없고, `handleSavePDF`만 해당됩니다.
- 권장: `onSelect`에서 `setTimeout(handleSavePDF, 0)`처럼 메뉴가 닫힌 다음 인쇄하거나, 메뉴 Content에 `no-print`/`print:hidden` 클래스를 붙이세요. 실기기(데스크톱 Chrome, iOS Safari)의 PDF 미리보기에서 확인을 권합니다.
- 한계: 이 환경에는 의존성이 설치되어 있지 않아 실제 브라우저로 재현하지는 못했습니다. 코드 근거로 판단한 결과입니다.

### 참고 [하] 테스트
- 정책 테스트(`sayuMobileReadingUx.policy.test.cjs`)는 소스 문자열만 검사합니다. 메뉴 항목을 선택했을 때 처리기 실행, 메뉴 닫힘, 인쇄 순서는 검증하지 않습니다. 위 항목을 고치면서 회귀 테스트를 추가할지 검토해 주세요.

### 이상 없음
- 삭제는 기존 사용자 정의 확인창(`showDeleteDialog`, zIndex 2000)을 그대로 엽니다. 노출 조건(`formatKey && recordDate && !isGrowthTimeline`)과 삭제 로직은 바뀌지 않았습니다.
- 메뉴 zIndex 1100이 모달 오버레이 1000보다 위에 있습니다. 처리기들은 인자를 쓰지 않으므로 `onSelect` 이벤트 객체를 넘겨도 영향이 없습니다.
- 성장타임라인 분기(텍스트 복사, 문서 보기 비활성 조건)와 EPUB 유료 잠금 동작이 유지됩니다.
- Firestore 경로, Functions, 인증·결제는 변경되지 않았습니다.
- 정책 테스트는 직접 실행해 통과했습니다. 빌드는 의존성이 없어 실행하지 못했습니다.


---
_Generated by [Claude Code](https://claude.ai/code)_

### 검토 결과 원문

## 판정: 승인

이전 지적(PDF 저장 때 열린 메뉴가 출력물에 찍힘)이 해결됐습니다. 새로 생긴 문제나 멈춤 조건도 없습니다. 저는 파일, Git, GitHub 모두 건드리지 않았습니다.

브랜치 `codex/sayu-detail-actions`, HEAD `17693f4d`. 직전 검토 기준(`67acd1e9`) 이후 바뀐 것은 2개 파일, 6줄 추가와 1줄 삭제뿐입니다. 작업 트리에는 추적되지 않는 `frontend/node_modules`만 있습니다.

### 변경 내용
```tsx
// SayuModal.tsx:2392
<DropdownMenuContent ... className="no-print min-w-52 rounded-xl bg-white text-slate-800">
```
```js
// sayuMobileReadingUx.policy.test.cjs:91-94
assert(/<DropdownMenuContent[^>]*className="no-print /.test(header), ...)
```

### 기존 인쇄 CSS가 포털에 적용되는지: 적용됩니다
1. **클래스가 실제로 붙는지**: `ui/dropdown-menu.tsx:44-47`은 `cn(기본클래스, className)`으로 클래스를 합칩니다. 따라서 `no-print`가 body 아래에 따로 붙는 메뉴 요소에 그대로 들어갑니다.
2. **숨김 규칙이 모달 밖에도 닿는지**: 숨김 규칙이 두 곳에 있고, 둘 다 특정 영역에 묶이지 않은 전체 페이지 규칙입니다.
   - `SayuModal.tsx:2163`의 `<style>` 태그: 모달 안에 있어도 문서 전체에 적용됩니다. `.no-print, .no-print *`에 `display:none !important`를 줍니다(:2167-2176).
   - `styles/index.css:20-24`: 같은 규칙이 전역으로 한 번 더 있습니다. 메뉴는 모달이 떠 있을 때만 존재하므로 둘 다 늘 함께 적용됩니다.
3. **다른 규칙에 덮이지 않는지**: 인쇄 블록 안의 `body`, `html`, `*` 규칙(:2190-2261)은 overflow, 높이, 그림자, 배경만 바꾸고 display나 visibility는 건드리지 않습니다. Radix 메뉴의 inline style과 Tailwind 애니메이션 클래스도 display를 정하지 않습니다. 그래서 `!important` 숨김이 이깁니다.
4. **남는 것**: Radix가 메뉴를 감싸는 빈 틀(`position:fixed`)은 남습니다. 내용이 없어 출력물에는 아무것도 찍히지 않습니다.

모달 바탕(`.no-print sayu-modal-overlay`, :2326)을 숨겨 온 것과 같은 방식이라, 이미 쓰이고 있는 방식을 메뉴에 넓힌 것입니다.

### 기존 동작
- 화면에서는 `.no-print`에 아무 스타일도 없어, 메뉴 모양과 동작이 직전 커밋과 같습니다.
- 메뉴 구성, 삭제 확인 흐름(`showDeleteDialog`), 성장타임라인 특례, EPUB 잠금, 복사, 인쇄(`handlePrint`)는 이번 커밋에서 바뀌지 않았습니다. 직전 검토에서 '문제 없음'으로 본 결과가 그대로 유지됩니다.
- Firestore 경로, Functions, 인증·결제 코드에는 변경이 없습니다.

### 멈춤 조건
컴포넌트 하나를 고친 중규모 작업입니다. 모델 교체, 라우터, 새 기능, 커밋 메시지와 실제 변경의 불일치("Hide record actions in PDF and print output", 실제로 그 변경입니다)에는 해당하지 않습니다. 운영 배포는 이미 승인됐으므로 기존 흐름(PR → preview → merge)대로 진행하면 됩니다.

### 참고 (막는 사항 아님)
- **테스트 직접 실행 못 함**: 정책 테스트를 돌리려 했지만 실행 권한이 승인되지 않았습니다. 테스트 통과(15건)는 기장님 보고를 근거로 판단했습니다.
- **실제 출력 확인 안 됨**: 새 정책 테스트도 코드 문자열만 확인합니다. 메뉴에서 'PDF 저장'을 골랐을 때 실제 출력물(Chrome 인쇄 미리보기나 헤드리스 `--print-to-pdf`)은 기장님도 저도 확인하지 않았습니다. 코드 근거로는 확실하지만, preview 단계에서 한 번 보시길 권합니다.
- **테스트가 깨지기 쉬움**: 정규식이 `className="no-print `로 시작하는 경우만 통과시킵니다. 나중에 클래스 순서를 바꾸기만 해도 실패합니다. 동작에는 영향이 없습니다.
- **이전 참고 사항**: `<Lock aria-label>`을 화면낭독기가 무시할 수 있는 점, 삭제 확인창에 dialog 역할과 포커스 가두기가 없는 점은 그대로 남아 있습니다. 둘 다 이번 수정 범위 밖입니다.

**Slack 기록용 확정 요약:** PR #467 `17693f4d` 독립 재검토(CC): 승인. 메뉴(포털)에 `no-print`를 붙였고, 전역 인쇄 CSS(SayuModal `<style>`, index.css) 둘 다 body 아래 메뉴에 적용됨을 코드로 확인. 덮어쓰는 규칙 없음. 화면 동작, 삭제 흐름, 타임라인 특례, 데이터 경로는 바뀌지 않음. 멈춤 조건 없음. preview에서 메뉴로 'PDF 저장' 미리보기 확인 권장(막는 사항 아님). CC는 정책 테스트를 직접 실행하지 못했고(권한 미승인), Slack에도 접근하지 않았으므로 게시는 기장님이 해 주세요.

### GitHub 독립 재검토 결과 원문

[GitHub 원문과 게시 시각](https://github.com/hkd620-lab/haru2026/pull/467#issuecomment-7339140788)

## 독립 재검토 (CC) — HEAD `17693f4d`

**결론: 새 발견 사항 없음.** 이전 검토(HEAD `67acd1e9`)의 지적 1건은 해결되었습니다.

### 해결된 문제
- **[중] 'PDF 저장' 시 열린 더보기 메뉴가 PDF에 찍힐 수 있음 → 해결**
  - `SayuModal.tsx:2392`의 `DropdownMenuContent`에 `no-print` 클래스가 추가되었습니다.
  - `ui/dropdown-menu.tsx`가 `cn(..., className)`으로 이 클래스를 Portal 안의 Content 요소에 그대로 붙입니다. 따라서 `@media print` 규칙(`SayuModal.tsx:2165-2176`, `styles/index.css:20-24`)이 적용됩니다. `handleSavePDF`가 메뉴가 닫히기 전에 `window.print()`를 동기로 호출해도 메뉴는 인쇄되지 않습니다. Radix popper 래퍼는 내용이 숨겨지면 빈 상태로 남습니다.
  - 회귀 방지 정책 단언이 추가되었습니다(`sayuMobileReadingUx.policy.test.cjs:91-94`).

### 새 문제
- 없음.

### 확인 범위
- base `main`(merge-base `39a5a69`) 대비 전체 diff 2파일과 직전 커밋 대비 diff를 읽었습니다.
- 메뉴 항목 처리기(`handleCopyText`·`handleCopyTimelineText`·`handleCopyWithImages`·`handleSavePDF`·`handleSaveEpub`·`handlePrint`, `SayuModal.tsx:988-1160`)를 확인했습니다. 모두 인자를 쓰지 않으므로 `onSelect`의 이벤트 객체를 넘겨도 영향이 없습니다.
- Portal 이벤트 버블링을 확인했습니다. 메뉴 클릭이 React 트리를 따라 올라가도 `.sayu-modal-inner`의 `stopPropagation`(`SayuModal.tsx:2351`)에서 멈춥니다. 그래서 오버레이의 `onClose`가 실행되지 않습니다.
- 삭제는 기존 사용자 정의 확인창(zIndex 2000)을 그대로 엽니다. 노출 조건(`formatKey && recordDate && !isGrowthTimeline`)과 삭제 로직은 바뀌지 않았습니다.
- 성장타임라인 분기와 EPUB 유료 잠금은 유지됩니다. 메뉴 zIndex 1100은 모달 1000보다 높습니다.
- Firestore 경로, Functions, 인증·결제 변경은 없습니다.
- 정책 테스트 `sayuMobileReadingUx.policy.test.cjs`를 직접 실행해 통과했습니다.
- 이 환경에서 실행하지 못한 것: `sayuEditedTitle.test.mjs`는 `esbuild`가 없어 실행하지 못했습니다(코드 결함 아님). `npm run build`는 의존성 다운로드(cdn.sheetjs.com)가 네트워크 정책으로 막혀 실행하지 못했습니다. 이 HEAD의 CI `build_and_preview`와 Deploy Preview는 성공입니다.
- 참고: 실기기(데스크톱 Chrome, iOS Safari)의 PDF 미리보기에서 메뉴가 찍히지 않는지 preview로 한 번 확인할 것을 권합니다.


---
_Generated by [Claude Code](https://claude.ai/code)_
