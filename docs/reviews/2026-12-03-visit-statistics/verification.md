# 로그인 계정 기준 방문 통계

- 기준: origin/main f062bc2a332ea2458699998891a463a323a5ddd0, 작업 브랜치 codex/account-visit-statistics. 원본 작업 폴더의 기존 미커밋 변경은 보존. 별도 worktree /private/tmp/haru-account-visits.
- 사용자 승인: 기능 구현·CC 검토·로컬 검증. 운영 배포 별도 승인. main 병합·운영 데이터 변경 없음.
- 신규 exports: recordServiceView, getVisitStatistics. 리전 asia-northeast3. users/{uid}/records/{date}와 Rules 변경 없음. 통계 전용 privateVisitStats/v1은 현재 Rules 기본 거부, Admin SDK만 사용.
- 서버 인증 UID의 HMAC-SHA256만 사용. 통계 문서에는 이메일·이름·IP 원문 없음. salt는 서버 전용 문서에 저장하며 API 응답에서 제외. 익명화가 아닌 가명화.
- 기간: 오늘, 오늘 포함 최근 7일, 집계 시작 이후 누적. 최근 30일의 시작 전 날짜는 ‘집계 전’. 집계 시작은 최초 제외 대상 아닌 방문의 서버 시각. 과거 소급 없음.
- 소급 조사: functions/src, frontend/src/app/contexts, frontend/src/firebase.ts의 lastSignInTime/lastLogin/lastSeen/page_view/analytics 검색에서 정확한 화면 진입 이력이 확인되지 않음. Firebase Auth 로그인 시각 자체도 화면 조회와 기간별 unique를 재구성하는 근거가 아님. 운영 로그 전수조사는 하지 않았으므로 과거 복원 불가능하다고 단정하지 않음.

## 검증

- functions: npm run build 통과.
- frontend: npm run build 통과(가짜 demo Firebase 환경변수 사용, 운영 연결 없음). 기존 청크 크기 경고 있음.
- FIRESTORE_EMULATOR_HOST=127.0.0.1:8189 GCLOUD_PROJECT=demo-haru-visits node --test functions/test/visitStats.emulator.test.cjs
- node frontend/test/visitStatistics.browser.cjs: 실제 컴포넌트/라우터 + 합성 인증/Callable 모킹, Chrome headless. 320/390/1280px 넘침 없음, 30일 행/집계 전/조회 단위/새로고침 오류/일반계정 차단, StrictMode/재렌더/화면 이동/백그라운드→전경 검증 통과. 실기기 운영 E2E와는 구분.
- 에뮬레이터: 다기기 같은 계정/다른 계정, 동시 중복 요청, KST 자정 전후, 자정 이후 지연 재전송, 7일 중복 제거/이전 방문 만료, 관리자·테스트 제외, 미인증/일반계정 차단, 클라이언트 UID 위조 무시 검증.

## CC 지적 반영

모든 요청/결과 원문: cc-request.md, cc-result.txt, cc-result-2.txt. 두 세션 모두 읽기 전용. 첫 세션이 지연되는 동안 두 번째 읽기 전용 요청을 시작했으며 두 결과 모두 보존함.

- randomUUID 호출 제거, getRandomValues 기반 UUID와 예외 시 추적 건너뛰기.
- 이메일 미인증 password 계정 UI 및 서버 제외. 익명 인증 서버 제외.
- 재시도 최대 5회, 재시도 가능한 오류만 같은 영수증으로 재시도. 영구 오류는 중단.
- 300ms 안정화 지연 중에 경로가 바뀌면 중간 화면 발송을 취소. 300ms보다 오래 걸리는 리다이렉트는 추가 집계 가능성이 있음.
- 고정 일일 조회 상한은 정상 조회를 영구 누락시킬 수 있어 대신 계정당 분당 30회 속도 제한(resource-exhausted로 재시도). 한 화면의 클라이언트 재시도는 최대 5회이므로 지속적인 네트워크/속도제한에서는 누락될 수 있음.
- 영수증 performance.now 기반 ageMs 최대 72시간 유효성(기기 시계와 독립), expireAt=서버 수신 4일 후. 만료된 요청은 거부하므로 TTL 삭제 후 재집계 방지. **TTL 정책은 아직 활성화하지 않았음.** 배포 승인 후 events 및 limits 컬렉션 그룹 expireAt TTL 설정 필요.
- 관리자 UID는 기존 isDeveloperUid UI 헬퍼 재사용.
- npm test:visit-statistics 스크립트 등록.

## 배포 전 결정 및 남은 한계

- VISIT_STATS_EXCLUDED_UIDS(쉼표 구분) 실제 테스트 UID 목록을 확정해 Functions 배포 설정에 반영. 2026-12-03 사용자 확인: 테스트 계정 없음. 관리자만 제외. 제외 변경은 기존 숫자에 소급 적용하지 않음.
- Functions 먼저 배포, 이후 Hosting. 대상 프로젝트 haru2026-8abb8. 배포할 함수는 신규 2개만. 기존 계정삭제/결제/인증 정책은 수정하지 않음.
- 가명 계정/날짜별 중복 제거 문서는 탈퇴 후에도 남음. 개인정보 보유기간·탈퇴 정리와 안내 문구는 배포 전에 확정·구현해야 함. 현재 단계는 운영 투입 준비 완료가 아님.
- 누적/일별 카운터는 단일 문서 트랜잭션. 큰 동시접속에서는 경합에 의한 실패/클라이언트 최대 재시도 후 누락 위험. 대규모 서비스용 샤딩은 이번 범위에서 미구현.
- 앱 내부 pathname 이동 및 새로고침을 조회로 정의. query/hash 변경, 화면 재렌더, 토큰 갱신, 백그라운드 요청은 추가 조회가 아님. 사용자가 화면에 진입했다가 발송 전 즉시 이동하면 해당 중간 화면을 제외할 수 있음.
- 운영 E2E, 배포·PR CI·Codex PR 자동 리뷰는 미실행. 로컬 검증을 운영 완료로 판정하지 않음.

## GitHub·Slack 대조

GitHub 관련 PR ‘방문’ 검색: 기존 #353/#182는 다른 작업. Slack #haru2026-개발의 ‘방문’ 검색 결과 역시 다른 작업 이력. 이번 기능의 기존 완료/배포 근거는 찾지 못했음. 최종 확정 요약은 공식 작업장부 지침에 따라 게시 여부와 링크를 종료 기록에 구분.

## 추가 재검토 반영

- cc-followup-result.txt의 N1: Date.now 제거, performance.now 경과시간 전송으로 기기 시계와 독립.
- N2: 분당30회로 하향. 1일 고정 상한은 정상 조회 수를 절삭하므로 도입하지 않음.
- N3: 실제 브라우저에서 0ms 지연의 리다이렉트 중복을 발견하여 300ms로 변경했고 재시험 통과.
- N4: 분 단위 속도 제한 필드를 일별 영구 중복 문서에서 별도 limits/{가명}으로 분리, expireAt=서버 수신 2일 후. TTL 활성화 전 실제 자동 정리되지 않음.
- N5: 익명 인증 제외, transient 재시도 정확히5회 중단, permanent 오류 중단, 암호화 API 부재 시 서비스 유지 시험 통과.

### 실행 출력 원문

```text

> build
> tsc && mkdir -p lib/fonts && cp src/fonts/*.ttf lib/fonts/

```

```text
✔ account deduplication, receipts, KST boundaries, exclusions, authorization and privacy (3579.639375ms)
ℹ tests 1
ℹ suites 0
ℹ pass 1
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 3749.93425
```

```text
PASS: 320/390/1280 layout, 30 rows, pre-start dates, refresh error, admin UI, StrictMode/rerender/route/background tracking
```

### 최종 프론트 빌드 출력

```text

> @figma/my-make-file@0.0.1 prebuild
> npm run validate:build-env


> @figma/my-make-file@0.0.1 validate:build-env
> node scripts/validate-build-env.mjs

Firebase build environment validation passed.

> @figma/my-make-file@0.0.1 build
> vite build

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - `__dirname` (vite.config.ts:30:47). Use `import.meta.dirname` instead
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
plugin-legacy 'modernTargets' option overrode the builtin targets of modern chunks. Some versions of browsers between legacy and modern may not be supported.
vite v8.3.5 building client environment for production...
transforming...
✓ 3310 modules transformed.
rendering chunks...
computing gzip size...
dist/manifest.webmanifest                          0.68 kB
dist/assets/pdf.worker.min-legacy-Cybx0agL.js      0.14 kB │ gzip:     0.13 kB
dist/assets/index.esm-legacy-CqdHN908.js           9.68 kB │ gzip:     3.94 kB
dist/assets/index.esm-legacy-FSUhfh4T.js          28.61 kB │ gzip:     9.58 kB
dist/assets/polyfills-legacy-B_Fkb3AJ.js         136.23 kB │ gzip:    49.23 kB
dist/assets/xlsx-legacy-kBrBLGzQ.js              495.10 kB │ gzip:   161.46 kB
dist/assets/pdf-legacy-C2G9txfd.js               535.06 kB │ gzip:   163.82 kB
dist/assets/index-legacy-DGZRI1Gb.js           5,659.78 kB │ gzip: 1,559.03 kB

[plugin builtin:vite-reporter]
(!) Some chunks are larger than 500 kB after minification. Consider:
- Using dynamic import() to code-split the application
- Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
- Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
[33m[INEFFECTIVE_DYNAMIC_IMPORT] [0m../../../../Users/heogyeongdae/Developer/HARU2026/frontend/node_modules/firebase/firestore/dist/esm/index.esm.js is dynamically imported by src/app/pages/AdminChecklistPage.tsx but also statically imported by src/app/assistants/haruLaw/HaruLawPanel.tsx, src/app/components/BookPublishReviewModal.tsx, src/app/components/DiaryLearnModal.tsx, src/app/components/FormatModal.tsx, src/app/components/GrowthTimelineCreator.tsx, ..., dynamic import will not move module into another chunk.

[33m[INEFFECTIVE_DYNAMIC_IMPORT] [0msrc/firebase.ts is dynamically imported by src/app/contexts/AuthContext.tsx but also statically imported by src/app/assistants/haruLaw/HaruLawPanel.tsx, src/app/components/BookPublishReviewModal.tsx, src/app/components/DiaryLearnModal.tsx, src/app/components/GrowthTimelineCreator.tsx, src/app/components/GrowthTimelineDocumentModal.tsx, ..., dynamic import will not move module into another chunk.

[33m[INEFFECTIVE_DYNAMIC_IMPORT] [0msrc/app/services/firestoreService.ts is dynamically imported by src/app/components/FormatModal.tsx but also statically imported by src/app/assistants/haruLaw/HaruLawPanel.tsx, src/app/components/GrowthTimelineCreator.tsx, src/app/components/ResultChatModal.tsx, src/app/components/SayuModal.tsx, src/app/components/TimelineCollageModal.tsx, ..., dynamic import will not move module into another chunk.

transforming...
✓ 3310 modules transformed.
rendering chunks...
computing gzip size...
dist/manifest.webmanifest                      0.68 kB
dist/assets/005에세이-BJ44_T9C.png                5.20 kB
dist/assets/001메모-DDW2_6Sd.png                 5.45 kB
dist/assets/006-nUdkMhJ6.png                   6.09 kB
dist/index.html                                7.48 kB │ gzip:     2.34 kB
dist/assets/youtube-phone-ukjm907s.png       235.33 kB
dist/assets/youtube-computer-DGTjYfN4.png    282.22 kB
dist/assets/pdf.worker.min-Dkey6ZUl.mjs    1,321.30 kB
dist/assets/index-zjF2FDhT.css               188.77 kB │ gzip:    33.78 kB
dist/assets/pdf.worker.min-WWY7VKxM.js         0.06 kB │ gzip:     0.08 kB
dist/assets/index.esm-BjcGWyen.js              9.55 kB │ gzip:     3.85 kB
dist/assets/index.esm-BLt45krB.js             28.45 kB │ gzip:     9.45 kB
dist/assets/xlsx-D0OjGUkV.js                 494.77 kB │ gzip:   161.10 kB
dist/assets/pdf-jTIFdoAY.js                  532.48 kB │ gzip:   159.35 kB
dist/assets/index-GB-aSGGh.js              5,449.65 kB │ gzip: 1,509.20 kB

[plugin builtin:vite-reporter]
(!) Some chunks are larger than 500 kB after minification. Consider:
- Using dynamic import() to code-split the application
- Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
- Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
[33m[INEFFECTIVE_DYNAMIC_IMPORT] [0m../../../../Users/heogyeongdae/Developer/HARU2026/frontend/node_modules/firebase/firestore/dist/esm/index.esm.js is dynamically imported by src/app/pages/AdminChecklistPage.tsx but also statically imported by src/app/assistants/haruLaw/HaruLawPanel.tsx, src/app/components/BookPublishReviewModal.tsx, src/app/components/DiaryLearnModal.tsx, src/app/components/FormatModal.tsx, src/app/components/GrowthTimelineCreator.tsx, ..., dynamic import will not move module into another chunk.

[33m[INEFFECTIVE_DYNAMIC_IMPORT] [0msrc/firebase.ts is dynamically imported by src/app/contexts/AuthContext.tsx but also statically imported by src/app/assistants/haruLaw/HaruLawPanel.tsx, src/app/components/BookPublishReviewModal.tsx, src/app/components/DiaryLearnModal.tsx, src/app/components/GrowthTimelineCreator.tsx, src/app/components/GrowthTimelineDocumentModal.tsx, ..., dynamic import will not move module into another chunk.

[33m[INEFFECTIVE_DYNAMIC_IMPORT] [0msrc/app/services/firestoreService.ts is dynamically imported by src/app/components/FormatModal.tsx but also statically imported by src/app/assistants/haruLaw/HaruLawPanel.tsx, src/app/components/GrowthTimelineCreator.tsx, src/app/components/ResultChatModal.tsx, src/app/components/SayuModal.tsx, src/app/components/TimelineCollageModal.tsx, ..., dynamic import will not move module into another chunk.

✓ built in 20.27s

PWA v1.3.0
mode      generateSW
precache  57 entries (16825.46 KiB)
files generated
  dist/sw.js
  dist/workbox-aade9d62.js
[33m[PLUGIN_TIMINGS] [0mJavaScript callbacks ran for 18.9s of this 20.3s build (93%).
The slowest callbacks, timed inside each callback (the wait before a callback starts is excluded, the time it awaits is included):
  - plugin vite:legacy-post-process renderChunk (84%, 17.0s, 12 calls)
Additional callback time came from the callbacks below and from callbacks under 1s.
2 callbacks are listed without a time. Their calls overlapped, so the time inside one call includes work from other calls. To find their cost, profile the build with `node --cpu-prof`:
  - plugin vite:asset load (26 calls)
  - plugin @tailwindcss/vite:generate:build transform (12 calls)
See https://rolldown.rs/reference/InputOptions.checks#bundlertimings for more details.

```

## CC 최종 조건 C1 처리

CC 최종 판정 원문: cc-final-result.txt. 코드 단계 조건부 승인(재설계 불필요), 운영 투입 미승인. 조건 C1에 따라 최종 소스에서 npm 테스트 두 개를 다시 실행함. 최신 stdout 원문은 아래에 보존. 기장은 이 조건의 실행 결과만 확인하며 공식 판정①은 PR/Codex 자동 리뷰/CI 없이 선언하지 않음.

### haru-visits-final-functions.log (로그 갱신 2026-12-03T13:09:16.383735+09:00)

```text

> test:visit-statistics
> npm run build && node --test test/visitStats.emulator.test.cjs


> build
> tsc && mkdir -p lib/fonts && cp src/fonts/*.ttf lib/fonts/

✔ account deduplication, receipts, KST boundaries, exclusions, authorization and privacy (4032.96775ms)
ℹ tests 1
ℹ suites 0
ℹ pass 1
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 4522.679084
```

### haru-visits-final-browser.log (로그 갱신 2026-12-03T13:09:07.490404+09:00)

```text

> @figma/my-make-file@0.0.1 test:visit-statistics
> node test/visitStatistics.browser.cjs

PASS: 320/390/1280 layout, 30 rows, pre-start dates, refresh error, admin UI, StrictMode/rerender/route/background/redirect tracking, UUID fallback, unverified exclusion, permanent/transient retry bounds
```

- 권장 R1: 일별 중복 문서 visited:true 외 필드 없음, events/limits의 expireAt Timestamp 존재 단언을 추가하여 검증. 구현 파일은 CC 최종 검토 이후 변경 없음.
- ageMs는 정확도 보조값이며 악의적인 요청을 완전히 막는 보안 장치가 아님. 장기간 OS 절전의 단조 시계 차이에 따른 극히 드문 만료 후 재시도 중복 가능성은 남음.
- 검토 당시 HEAD는 모든 실행에서 f062bc2a332ea2458699998891a463a323a5ddd0 + 당시 미커밋 변경. 최종 구현 파일 해시는 source-manifest.json으로 식별. 각 결과 파일의 mtime은 종료 기록의 review-runs.json에 보존.

원문 출력의 후행 공백·제어문자까지 보존한 값은 raw-output-originals.json에 저장. txt/md 표시본은 후행 공백만 정리.
