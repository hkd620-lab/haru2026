# 설치 안내 배너 — CC 독립 검토 1차 원문

- 검토자: Claude Code(데스크톱 CC, 독립 검토 역할). 구현·수정 미참여.
- 검토 시각: 2026-12-03 KST 오전, 같은 세션에서 1차 검토 → 추가 요청에 따른 최종 판정 순으로 수행. 이 문서 저장 시각 2026-12-03 08:19 KST.
- 기준: `/private/tmp/haru-persistent-install-guide`, 브랜치 `codex/persistent-install-guide`, HEAD `ac3c85da` 위 **미커밋 변경**(`frontend/src/main.tsx` 수정, `AppInstallBanner.tsx`·`AppInstallBanner.css`·`frontend/test/install-banner-preview/`·`docs/reviews/2026-12-03-persistent-install-guide.md` 신규).
- 검토 중 코드 파일 수정·커밋·push·병합·배포 없음. 측정은 세션 임시 폴더의 배너 복제 HTML(같은 CSS)로 수행. 이 문서는 허대표님이 허용한 원문 보존용 문서 1개이며, 기존 문서는 수정하지 않음.
- 이후 상태: 기장이 1~3(sticky 해제·일반 흐름 상시 안내, 인쇄 제외, 360px 배치 개선)과 4~6(이벤트·설치 이력 보완)을 반영할 예정. 이 문서 저장 시점에는 코드 변경 전이며 재검토는 시작하지 않음.

---

## 1. 첫 요청 원문

> 기장(Codex)의 독립 검토 요청입니다. 파일 수정·커밋·push·병합·배포 금지. 현재 HARU2026 원본 작업 폴더의 미커밋 변경은 건드리지 마세요. 검토 대상은 별도 worktree /private/tmp/haru-persistent-install-guide 의 frontend/src/app/components/AppInstallBanner.tsx, AppInstallBanner.css, frontend/src/main.tsx의 배너 추가, frontend/test/install-banner-preview/ 입니다. 기준 HEAD ac3c85da 위 미커밋 변경입니다. 요구: 설치 전 상단에 앱 설치 강조 안내를 계속 표시, 설치 취소 후 유지, 설치 완료 또는 앱 실행 시 숨김, 브라우저별 설치 방법 제공. 빌드 통과(시험용 Firebase 값), 360px 배치 및 모의 설치 취소/완료 브라우저 시험 통과. 실제 OS 설치 및 통합 화면은 미검증. 검증 기록 docs/reviews/2026-12-03-persistent-install-guide.md도 읽어주세요. 이전 CLI 검토 시도는 인수 오류와 OAuth 401로 실행되지 않았고 검토 판정·지적은 없습니다. 이번에도 CLI 재시도는 OAuth 401로 실패했지만 데스크톱 CC는 열려 있어 이 경로로 요청합니다. 일반 브라우저 탭에서 기존 설치 여부를 항상 감지할 수 없는 한계, sticky 헤더/모달과의 겹침, 모바일 표시 및 설치 이벤트 처리를 특히 검토해주세요. 근거와 파일 위치를 들어 버그·회귀·검증 누락을 보고하고, 작업 규모 및 정책상 멈춤 조건과 승인/수정 후 승인/재설계 판정을 답해주세요. 수정은 기장이 담당합니다.

## 2. 첫 요청에 대한 결과 원문

````markdown
## 판정: 수정 후 승인. main 병합 전에 허대표님 승인이 필요합니다

설치 이벤트를 받고, 취소 뒤에도 배너를 유지하고, 설치 앱(standalone)으로 열면 숨기는 기본 동작은 맞게 짜여 있습니다. 하지만 배너가 `main.tsx`에서 라우터 밖 맨 위에 붙어 **모든 화면에 영향을 줍니다.** 그 결과 PDF 인쇄, 각 페이지의 고정 머리줄, 작은 휴대폰 화면에서 회귀가 생깁니다. 아래 1~3번은 고쳐야 하고, 4~6번은 고치기를 권합니다. 파일은 수정하지 않았고, 검토 worktree는 처음 상태 그대로입니다(`git status`로 확인).

### 고쳐야 할 것

**1. PDF·인쇄에 설치 배너가 함께 찍힘 (회귀)**
- 배너는 `<App />` 바깥에 있는데(`main.tsx:37`), CSS에 인쇄용 규칙이 없습니다.
- 인쇄 기능이 있는 화면들은 자기 영역만 숨깁니다. 그래서 배너는 그대로 인쇄됩니다.
  - `SayuModal.tsx:2165-2176`: `.no-print`, `.sayu-page-container`만 숨김
  - `NovelStoryPage.tsx:359-362`, `MergePage.tsx:430`, `MergeViewerPage.tsx:526`도 같은 방식
- 앱 전체 인쇄 규칙(`styles/index.css:20`)도 `.no-print`에만 적용됩니다.
- 영향: 점검 대상인 SAYU를 포함해 `window.print()`를 쓰는 8개 파일. `PDFPreviewModal`은 `visibility:hidden` 방식이라, 배너가 안 보여도 자리를 차지해 첫 장 위쪽이 비어 나올 수 있습니다(실제 출력은 미확인).
```css
@media print { .haru-install-banner { display: none !important; } }
```
  (또는 `<aside>`에 `no-print` 클래스를 추가)

**2. 화면을 내리면 각 페이지의 고정 머리줄이 배너에 가려짐 (회귀)**
- 배너는 `position: sticky; top: 0; z-index: 40`입니다(`AppInstallBanner.css:3-5`).
- 앱 안에도 `top:0`에 붙는 머리줄이 18곳 있고, 모두 z-index가 10~20이라 배너 밑으로 들어갑니다.
- 특히 모의 전자소송의 **"연습용 모의 화면입니다. 실제 법원에 제출되지 않습니다"** 경고(`LawsuitPracticePage.tsx:655`, `EcourtPracticeHomePage.tsx:89`)가 가려집니다.
  - 같은 CSS로 360px 복제 화면을 만들어 확인했습니다. 600px 내린 뒤 경고 위치의 맨 위 요소를 조회하니 경고가 아니라 설치 배너였습니다.
  - 모의 화면이라는 경고가 안 보이는 것은 단순한 배치 문제가 아니라 안전 표시 문제입니다.
- 다른 예: `RecordBookPage.tsx:440`, `ElderBookPage.tsx:165`, `NovelStudio.tsx:1387`, `DiaryLearnPage.tsx:549`, `BookReader.tsx:204`. 화면을 내리면 뒤로가기와 제목이 가려집니다.
- 전체 화면 모달(z-index 50 이상, 1000)은 배너를 덮습니다. `LawsuitPracticePage.tsx:1486`의 z-40 모달도 DOM 순서가 뒤라서 배너를 덮으므로 문제없습니다.

**3. 모바일에서 배너가 화면을 계속 크게 차지함**
- 360×740 실측: 접힌 상태 **140.5px(19%)**, 설치 방법을 펼치면 **314px(42%)**.
- 이 높이가 화면 위에 계속 붙어 있고, 아래쪽 BottomNav까지 더하면 실제로 쓸 수 있는 화면이 크게 줄어듭니다. 글자를 크게 쓰는 은퇴자 사용자에게는 더 불리합니다.
- 제안: `position: relative`로 바꿔 화면을 내리면 함께 사라지게 합니다. 화면을 열 때마다 맨 위에 나오므로 "계속 표시" 요구는 그대로 충족됩니다. 꼭 고정하려면 한 줄(약 56px)짜리로 줄이고, 설치 방법은 고정하지 않은 영역에서 펼치게 합니다.
- 1~3번이 고쳐지면 2번의 머리줄 가림도 함께 풀립니다.

### 고치기를 권하는 것

**4. 설치를 마친 사용자가 일반 브라우저 탭으로 다시 오면 배너가 또 나옴.** 요구한 "설치 완료 시 숨김"이 일부만 충족됩니다.
- 설치 여부는 standalone 화면이거나, 지금 열린 화면에서 `appinstalled` 이벤트를 받았을 때만 알 수 있습니다(`AppInstallBanner.tsx:16`, `:26`). 이 값은 어디에도 저장되지 않습니다.
- Chrome은 이미 설치된 앱에 대해서는 `beforeinstallprompt`를 보내지 않습니다. 그래서 설치한 사용자는 브라우저 탭에서 "설치 방법 보기"를 계속 보게 됩니다.
- 보완 방법:
  - `appinstalled`를 받거나 standalone으로 실행될 때 `localStorage`에 기록합니다. Android Chrome의 설치 앱은 브라우저와 저장소를 같이 쓰므로 효과가 있습니다. iOS의 홈 화면 앱은 저장소가 분리돼 있어 효과가 없습니다.
  - 또는 manifest에 `related_applications`(webapp)를 넣고 `navigator.getInstalledRelatedApps()`로 확인합니다. 이 방법은 `vite.config.ts`의 manifest도 바꿔야 합니다.
- 설치 기록이 있을 때 배너를 완전히 숨기지 말고 "홈 화면 아이콘으로 열기" 정도의 짧은 안내로 바꾸면, 앱을 지운 경우에도 대응할 수 있습니다.

**5. 설치 이벤트를 놓칠 수 있음.** 이벤트를 받는 코드가 `useEffect`(`:23-40`) 안에 있어서, React가 첫 화면을 그린 뒤에야 등록됩니다. 빌드에서 큰 번들 경고가 나온 만큼 그보다 먼저 이벤트가 올 수 있고, 그러면 수동 안내로만 떨어집니다. 모듈을 불러오는 시점에 이벤트를 먼저 받아 두는 편이 안전합니다.

**6. 설치를 수락한 직후 버튼이 잠깐 "설치 방법 보기"로 바뀜.** 수락해도 `finally`(`:51`)에서 이벤트만 지우고 설치 상태는 그대로 둡니다. 수락 직후 `appinstalled`가 늦게 오면 그 사이에 버튼 글자가 바뀝니다. 수락 결과(`outcome === 'accepted'`)일 때 바로 `setInstalled(true)`를 하면 해결됩니다.

### 작은 지적
- 컴퓨터용 Firefox는 웹 앱을 설치할 수 없는데 배너가 계속 뜹니다. macOS Safari는 `ios=false`로 판정돼 Chrome용 안내를 받습니다(실제 방법은 "파일 → Dock에 추가").
- `padding: 14px max(16px, env(safe-area-inset-left))`(`:6`)는 오른쪽 여백에도 왼쪽 안전영역 값을 씁니다.
- 안내가 접혀 있을 때 `aria-controls`가 화면에 없는 id를 가리킵니다(`:65`).
- **커밋 주의:** `frontend/node_modules` 심볼릭 링크가 추적되지 않은 파일(`??`)로 잡힙니다. `.gitignore`의 `node_modules/`는 폴더에만 걸리고 심볼릭 링크에는 걸리지 않기 때문입니다. `git add -A`를 쓰면 링크가 커밋되니 파일을 지정해서 추가해야 합니다.

### 검증 누락
- 자동 시험이 없고, 확인용 페이지는 손으로 눌러 보는 방식뿐입니다. `tsconfig`의 `include`가 `["src"]`라서 `test/install-banner-preview/preview.tsx`는 타입 검사도 받지 않습니다.
- 앱 전체 화면과 함께 본 시험이 없습니다: 인쇄, 고정 머리줄, 랜딩·로그인·`/ai-import`·`/auth/callback`.
- 실기기 시험이 없습니다: iOS Safari, Samsung Internet, 카카오톡 인앱 브라우저, 이미 설치한 사용자의 브라우저 탭.
- 설치 가능 조건 확인 필요: 앱 셸 서비스워커를 등록하는 코드가 보이지 않습니다(`vite.config.ts:41` `injectRegister: null`, `src`에 `registerSW` 호출 없음). 그래서 실제 배포 환경에서 브라우저별로 `beforeinstallprompt`가 오는지 실기기로 봐야 합니다.

### 정책·규모
- 코드는 약 120줄로 작지만, 랜딩과 홈을 포함한 **모든 화면 맨 위에 계속 보이는 새 기능**입니다. 배포 원칙의 대규모(새 기능·홈화면)에 해당하므로, 멈춤 조건대로 main 병합 전에 허대표님 승인이 필요합니다.
- Firestore 경로, Functions, 포도 로고·앱 아이콘은 건드리지 않았습니다(해당 없음).

> **Slack 기록용 확정 요약** — CC 독립 검토(2026-12-03, `codex/persistent-install-guide`, HEAD `ac3c85da` 위 미커밋 변경): **수정 후 승인.** 필수 수정 ① 인쇄 시 배너 숨김 ② sticky 배너가 모의 전자소송 경고 등 페이지 고정 머리줄 18곳을 가림 ③ 360px에서 140/314px를 계속 차지 → 고정 해제 또는 축소. 권장 ④ 설치 상태 저장 ⑤ 설치 이벤트 조기 수신 ⑥ 수락 직후 숨김. 커밋 시 `frontend/node_modules` 링크 제외. 전 화면에 보이는 새 기능이라 main 병합 전 허대표님 승인 필요.

이 검토 결과를 기장이 보도록 Slack 스레드에 게시할까요?
````

## 3. 추가 요청 원문

> 추가 요청: 필요한 코드 확인은 충분히 진행된 것으로 보입니다. 현 시점의 근거로 최종 지적과 판정을 마무리해 주세요. 인쇄 배너 출력, 실제 사용되는 sticky 헤더 및 모달 겹침을 우선순위로 구분하고, 실행되지 않는 TopBar는 활성 경로 여부를 구분해 주세요. 파일은 계속 수정하지 마세요.

## 4. 추가 요청에 대한 결과 원문 (최종 판정)

````markdown
## 최종 판정: 수정 후 승인. main 병합 전에 허대표님 승인이 필요합니다

설치 이벤트를 받고, 취소 뒤에도 배너를 유지하고, 설치 앱으로 열면 숨기는 기본 동작은 맞습니다. 배너가 라우터 밖 최상위에 있어서(`main.tsx:37`) 생기는 인쇄·고정 머리줄 회귀만 고치면 승인할 수 있습니다. 판정을 바꿀 새 근거는 없습니다. 아래 우선순위는 지금까지 확인한 근거로 정했고, 이번에 한 일은 활성 경로 여부를 import 기준으로 대조한 것뿐입니다. 파일은 수정하지 않았습니다.

### P1: 병합 전에 꼭 고칠 것

**① 인쇄·PDF에 배너가 찍힘**
- 배너 CSS에 인쇄용 규칙이 없습니다. 앱 전체 규칙(`styles/index.css:20`)은 `.no-print`에만 적용됩니다.
- 인쇄 기능이 있는 화면들은 자기 영역만 숨깁니다. 그래서 `<App />` 바깥에 있는 배너는 그대로 인쇄됩니다.
  - SAYU: `SayuModal.tsx:2165-2176`
  - 소설 이야기: `NovelStoryPage.tsx:359-362`
  - 모아보기: `MergePage.tsx:430`, `MergeViewerPage.tsx:526`
- `PDFPreviewModal.tsx:127-133`은 `visibility:hidden` 방식이라 배너가 안 보여도 자리는 남습니다. 첫 장 위쪽이 비어 나올 수 있습니다(실제 출력은 미확인).
- 수정: `@media print { .haru-install-banner { display:none !important } }` 또는 `no-print` 클래스 추가.

**② 활성 화면의 고정 머리줄이 배너에 가려짐**
- 배너는 `sticky; top:0; z-index:40`이고, 아래 머리줄들은 모두 `top:0`, z-index 10~20입니다. 화면을 내리면 배너 밑으로 들어갑니다.
- 모두 `App.tsx`에서 import돼 라우트에 연결된 활성 화면입니다.

| 중요도 | 위치 | 가려지는 것 |
|---|---|---|
| 최우선 | `LawsuitPracticePage.tsx:655`, `EcourtPracticeHomePage.tsx:89` (z-20) | "연습용 모의 화면입니다. 실제 법원에 제출되지 않습니다" 안전 경고. 360px 복제 화면 실측에서 경고 자리 맨 위 요소가 설치 배너였음 |
| 높음 | `RecordBookPage.tsx:440`, `ElderBookPage.tsx:165`, `BookReader.tsx:204`, `BookCreate.tsx:212` | 제목, 뒤로가기 |
| 높음 | `NovelStudio.tsx:1387`, `NovelStoryPage.tsx:183`, `DiaryLearnPage.tsx:549`, `ProphecyFromRecord.tsx:432`, `PlantDetectivePage.tsx:2152`, `SayuHealthHospitalPage.tsx:127` | 페이지 머리줄 |

**③ 360px에서 화면을 계속 크게 차지함**
- 실측: 접힌 상태 140.5px(19%), 설치 방법을 펼치면 314px(42%).
- 수정: 고정을 풀거나(`position: relative`, 화면을 열 때마다 맨 위에 나오므로 "계속 표시" 요구는 유지됨), 한 줄짜리로 줄입니다. 고정을 풀면 ②도 함께 해결됩니다.

### P2: 병합 전에 확인·보완을 권함
- **`MergeViewerPage.tsx:710-716`**: `fixed; top:56px; zIndex:40`인 뷰어입니다. DOM 순서가 뒤라 배너를 덮어서, 배너는 위쪽 56px만 보입니다. 설치 버튼(추정 y≈78~126)이 뷰어에 가려집니다. 기능이 깨지는 것은 아니지만 겹쳐 보입니다.
- **설치 상태를 저장하지 않음**(`AppInstallBanner.tsx:16`, `:26`): 설치를 마친 사용자가 일반 브라우저 탭으로 다시 오면 "설치 방법 보기"가 또 나옵니다. 일반 탭에서 설치 여부를 항상 알 수 없는 한계는 인정합니다. 그래도 `appinstalled`를 받거나 standalone으로 실행될 때 `localStorage`에 기록하면 Android에서는 개선됩니다. iOS는 홈 화면 앱의 저장소가 분리돼 있어 효과가 없습니다.
- **설치 이벤트를 놓칠 수 있음**: 이벤트를 받는 코드가 `useEffect`(`:23-40`) 안에 있어 첫 화면을 그린 뒤에야 등록됩니다. 모듈을 불러오는 시점에 먼저 받아 두는 편이 안전합니다.
- **수락 직후 버튼 글자가 바뀜**(`:51`): 수락 결과(`outcome === 'accepted'`)일 때 바로 숨기도록 합니다.

### P3: 작은 지적
- 컴퓨터용 Firefox는 설치할 수 없는데 배너가 계속 뜹니다. macOS Safari는 Chrome용 안내를 받습니다.
- `padding`(`:6`)이 오른쪽 여백에 왼쪽 안전영역 값을 씁니다.
- 안내가 접혀 있을 때 `aria-controls`가 화면에 없는 id를 가리킵니다(`:65`).
- **커밋 주의:** `frontend/node_modules` 심볼릭 링크가 추적되지 않은 파일로 잡힙니다. `git add -A`를 쓰면 함께 커밋됩니다.

### 지적에서 뺀 것 (문제 아님 또는 실행되지 않는 코드)
- **TopBar는 실행되지 않습니다.** `TopBar.tsx:10`(`fixed top-0 z-50`)은 `Layout.tsx`에서만 쓰이고, `Layout`을 import하는 곳이 없습니다. 배너와 겹칠 일이 없으니 지적에서 뺍니다. `VaultPage.css:252`도 `VaultPage`를 import하는 곳이 없어 실행되지 않습니다.
- **일반 모달은 문제없습니다.** `fixed inset-0`인 z-50(18곳), z-[9999](2곳), inline z-index 1000 이상 모달(`RecordPage.tsx:1295`, `ExportModal.tsx:423` 등)은 모두 배너를 덮습니다. `LawsuitPracticePage.tsx:1486`(z-40)은 배너와 z-index가 같지만 DOM 순서가 뒤라 배너를 덮습니다. 다만 DOM 순서에 기대는 구조라 나중에 깨지기 쉽습니다.
- **모달 안의 고정 머리줄도 문제없습니다.** `SayuHealthHospitalPage.tsx:319`, `SayuHealthLibraryPage.tsx:208`, `HomePersonalizationModal`은 z-50 이상 모달의 스크롤 영역 안에서만 고정되므로 배너와 겹치지 않습니다. `HouseholdPage.css:764`는 아래쪽(`bottom`)에 붙어 해당 없습니다.

### 검증 누락
- 자동 시험이 없습니다. 확인용 `preview.tsx`는 `tsconfig`의 `include: ["src"]` 밖이라 타입 검사도 받지 않습니다.
- 앱 전체 화면과 함께 본 시험이 없습니다: 인쇄 출력, 위 고정 머리줄 화면들, 랜딩·로그인·`/ai-import`.
- 실기기 시험이 없습니다: iOS Safari, Samsung Internet, 카카오톡 인앱, 이미 설치한 사용자의 브라우저 탭.
- 앱 셸 서비스워커 등록 코드가 보이지 않습니다(`vite.config.ts:41` `injectRegister: null`). 배포 환경에서 브라우저별로 `beforeinstallprompt`가 실제로 오는지 실기기 확인이 필요합니다.

### 정책
- 코드는 약 120줄로 작지만, 랜딩·홈을 포함한 모든 화면 맨 위에 계속 보이는 새 기능입니다. 배포 원칙의 대규모(새 기능·홈화면)에 해당하므로 멈춤 조건이 적용됩니다.
- Firestore 경로, Functions, 포도 로고·앱 아이콘은 바뀌지 않았습니다.

> **Slack 기록용 확정 요약** — CC 독립 검토 최종(2026-12-03, `codex/persistent-install-guide`, HEAD `ac3c85da` 위 미커밋 변경): **수정 후 승인.** P1 ① 인쇄 시 배너 숨김(SAYU·NovelStory·Merge 인쇄에 배너 출력) ② sticky 배너가 활성 화면의 고정 머리줄을 가림, 특히 모의 전자소송 안전 경고 ③ 360px에서 140/314px 상시 점유 → 고정 해제 또는 축소. P2: MergeViewer 겹침, 설치 상태 저장, 설치 이벤트 조기 수신, 수락 직후 숨김. TopBar·VaultPage는 실행되지 않아 제외, z-50 이상 모달은 문제없음. 커밋 시 `frontend/node_modules` 링크 제외. 전 화면 새 기능이라 main 병합 전 허대표님 승인 필요. 수정은 기장 담당.
````
