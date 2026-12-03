# 배포 사전검사 스크립트 독립 확인

이전 3차 검토 원문을 아래 전부 첨부. 코드는 ceba0ea3 승인, 변경 없음. 이전 스크립트 검토 때 CODE=caa652d6인 초안이 읽혔으나 현재 스크립트는 CODE=ceba0ea336e1039e4036c6b6bb69a2c298adea89로 지정되어 있다. CODE..HEAD가 docs/reviews 신규 추가만 허용하도록 엄격히 유지. 추가로 caa652d6..HEAD -- functions firebase.json diff 없음도 assert한다. 이 범위는 실제 git diff에서도 비어 있음.

새 읽기 전용 독립 세션에서 /private/tmp/haru-visit-calendar-deploy.py 현재 전체를 읽어 이전 필수 지적이 해소됐는지 확인. sourceCode 기준값, CODE..HEAD 검사, functions/firebase.json 동일성, 하위호환 단일 함수 배포와 환경값 보존 판단만 요청. 파일 수정/실행/배포/Slack 전송 금지.

실측: 설치 firebase-tools 15.16.0 lib/deploy/functions/prepare.js:92가 configDir을 options.config.path로 해석, lib/functions/projectConfig.js:147은 c.configDir || c.source 반환. 업데이트 알림 캐시 쓰기 실패는 CLI --version 출력 이후 별도 경고일 뿐 설정 변경은 하지 않음. 환경파일 임시0700/0600 보존. 배포 전 revision proof.before 저장, 문제 시 승인된 이번 배포 범위 내 직전 revision으로 100% 트래픽 복구 가능. 정상 시 불필요한 복구 명령 실행하지 않음.

최신 Codex 리뷰 ceba0ea3 완료(2026-12-03T08:11:31Z), 지적0·미해결0. PR CI 통과. CC 코드단계 승인 원문 변경 없이 유지. 사용자 배포 승인 있음.

이전 3차 원문:

## 판정: 코드는 승인합니다. 배포 스크립트는 21행을 고친 뒤 실행해야 합니다

이 판정은 코드 단계에 한정되며, 병합·배포 승인은 포함하지 않습니다.
- **코드(ceba0ea3):** 승인합니다. 규모는 중규모이고, 멈춤 조건에 해당하는 사항은 없습니다.
- **배포 스크립트:** 데이터를 망가뜨릴 위험은 없습니다. 다만 지금 상태로 실행하면 **21행 사전 확인에서 반드시 멈추고**, 배포는 시작되지 않습니다. 고친 뒤에 실행해야 합니다.

검토 방법: 읽기 전용으로 `VisitTracker.tsx` 전문, 브라우저 테스트 95–124행, 배포 스크립트 전문, `firebase.json`, `functions/package.json`, `visitStats.ts`의 params 정의를 직접 읽었습니다. 셸 도구가 없어 `git diff`, 빌드, 테스트는 직접 실행하지 못했습니다. 그래서 "caa652d6 이후 Functions source가 그대로"라는 설명은 확인하지 못했습니다.

## 1. 코드 변경 (VisitTracker interaction)

```ts
// VisitTracker.tsx:48-54
const retry = () => { void send(); };                 // 30초 타이머: 같은 날 재시도만
const activity = () => { void send(true); };          // visibilitychange · online
const interaction = () => { if (view.day !== koreaDay()) void send(true); };  // pointerdown · keydown
```

| 확인 항목 | 결과 |
|---|---|
| Codex P2 (같은 날 타이핑·클릭이 재시도 횟수 5회를 소진) | 해결. 같은 날 조작은 `send`를 호출하지 않으므로 `attempts`가 늘지 않습니다. |
| 날짜가 바뀐 뒤 첫 조작으로 집계 | 유지. 날짜가 다를 때만 `send(true)`를 호출하고, 그 안에서 id·`openedPerf`·`attempts`를 초기화합니다(:30-35). |
| 날짜 전환 직후 첫 전송이 일시 오류로 실패한 경우 | `view.day`가 이미 새 날짜로 바뀌어 이후 조작은 무시됩니다. 재시도는 30초 타이머·visibility·online이 맡고, 최대 5회로 제한됩니다. 정상입니다. |
| 연속 조작 중 중복 전송 | `view.pending`으로 막힙니다. |
| 이벤트 해제 | 네 종류 모두 정리 함수에 들어 있습니다. |
| 켜둔 탭의 자정 후 자동 집계 (1·2차 조건 ②) | 회귀 없음. 타이머는 여전히 `send()`(새 날짜 허용 안 함)를 호출합니다. |

테스트 :113-120도 의미 있게 짜여 있습니다.
- 일시 오류 상태에서 첫 전송이 실패합니다.
- 이어서 조작 40회를 보내도 추가 요청은 0회입니다.
- 오류를 해제하고 `online` 이벤트를 보내면 정확히 1회 전송되어 회복합니다.

날짜 전환 후 첫 조작으로 집계되는 경로(:108)도 같은 실행에서 함께 통과했습니다.

## 2. 배포 스크립트 — 고칠 것 (배포 전 필수)

**21행이 지금 HEAD에서는 반드시 실패합니다.**
```python
CODE='caa652d6...'
afterreview=run(['git','diff','--name-status',CODE+'..HEAD']).splitlines()
assert all(x.startswith('A\tdocs/reviews/') for x in afterreview)   # ← ceba0ea3의 M frontend/... 때문에 실패
```
ceba0ea3에서 `frontend/src/app/components/VisitTracker.tsx`와 브라우저 테스트가 수정됐으므로 이 확인은 통과하지 못합니다. 아래처럼 바꿀 것을 제안합니다. 의도는 "Functions 쪽은 검토본과 같고, 그 밖의 변경은 허용 목록 안에 있다"를 확인하는 것입니다.
```python
assert not run(['git','diff','--name-only',CODE+'..HEAD','--','functions','firebase.json']).strip()
allowed=('docs/reviews/','frontend/src/app/components/VisitTracker.tsx','frontend/test/visitStatistics.browser.cjs')
assert all(p.startswith(allowed) for p in run(['git','diff','--name-only',CODE+'..HEAD']).split())
```
이렇게 바꾸면 "Functions source는 caa652d6 이후 동일"이라는 설명이 실행할 때 기계적으로 확인됩니다. proof 기록에도 `sourceCode`(caa652d6)와 `sourceHead`(ceba0ea3)가 함께 남으므로 기록상 문제는 없습니다.

## 3. 배포 스크립트 — 위험 검토 (문제 없음 또는 확인 권고)

| 항목 | 판단 |
|---|---|
| 배포 대상 한정 | `--only functions:getVisitStatistics`이고, 리전 상수는 asia-northeast3입니다. 리전은 코드의 함수 정의를 따르며, 1차 검토에서 asia-northeast3 유지를 확인했습니다. 다른 함수, Rules, Hosting은 건드리지 않습니다. 임시 `firebase.json`의 codebase·runtime·predeploy·ignore도 저장소 `firebase.json`과 같습니다. |
| 환경값 보존 | 배포된 함수의 실제 환경변수에서 예약 키를 뺀 값을 0600 권한의 임시 `.env.haru2026-8abb8`에 씁니다. 배포 후에는 같은 값인지(:52), secret 연결이 그대로인지(:53) 확인합니다. 로그에서 값은 가립니다. 설계는 맞습니다. |
| 집계 시작 시각 | 배포 전 `VISIT_STATS_COLLECTION_START=='2026-12-11T00:00:00+09:00'`을 확인하고(:34), 배포 후 다시 대조합니다. 코드 기본값도 같은 시각이라(visitStats.ts:11) 이중으로 안전합니다. |
| **확인 권고 ①: `configDir` 지원 여부** | 이 기능이 있는 firebase-tools 버전인지 실행 전에 `firebase --version`으로 확인해 주세요. 지원하지 않는 버전이면 이 키가 무시되고, `functions/`에는 `.env*`가 없으므로 사용자 환경변수 없이 배포됩니다. 그러면 `VISIT_STATS_EXCLUDED_UIDS`가 기본값 `''`로 바뀝니다. :52가 이를 잡아내지만 **배포가 끝난 뒤**에야 잡아냅니다. |
| **확인 권고 ②: 되돌리는 절차** | 배포 후 확인이 실패하면 스크립트는 FAILED만 기록하고 자동으로 되돌리지 않습니다. 직전 revision은 `proof.before.revision`에 남습니다. 실패하면 `gcloud run services update-traffic <service> --to-revisions=<이전 revision>=100 --region=asia-northeast3`로 되돌린다는 절차를 미리 정해 두기를 권합니다. |
| 확인 권고 ③: lib 파일 | predeploy 빌드가 git에 등록된 `functions/lib/*` 파일을 다시 만듭니다. 그래서 배포 후 작업 트리가 dirty가 됩니다(2차 검토 A와 같은 원인). 배포 후 `git status`를 확인하고, 그 변경을 커밋에 섞지 않아야 합니다. |
| 사소한 점 | `assert`는 `python -O`로 실행하면 사라집니다. 반드시 `python3 <스크립트>`로 그냥 실행해 주세요. 22행은 그 사이 main이 앞서 나가 있으면 멈추는데, 의도된 안전장치입니다. |
| 배포 순서 | 함수를 먼저 올려도 안전합니다. 옛 화면은 `month` 없이 호출하면 서버가 현재 월로 응답하고, 새로 생긴 필드는 무시합니다. 반대로 새 화면이 옛 함수를 만나도 `calendarDays ?? days`로 대체 처리됩니다. |

## 4. 배포 전 남은 일 (기장)

1. 배포 스크립트 21행을 위처럼 고칩니다. 고친 부분은 이번 검토에 참여하지 않은 쪽이 한 번 더 봅니다. 사소한 수정이므로 diff 대조로 충분합니다.
2. `git diff caa652d6..HEAD -- functions firebase.json` 결과가 비어 있음을 실측합니다. 고친 21행이 이를 자동으로 확인합니다.
3. `firebase --version`이 `configDir`을 지원하는 버전인지 확인하고, 되돌리는 절차를 준비합니다.
4. 배포 후 다음을 확인합니다.
   - 배포 revision에서 `listUsers`를 실제로 호출해 봅니다(2차 검토에서 넘어온 항목).
   - 운영 관리자 화면에서 가입 계정 수와 31칸 달력을 읽어 확인합니다.
   - `functions/lib` 파일의 dirty 상태를 정리합니다.

**규모:** 중규모. **멈춤 조건:** 해당 없음. 집계 의미("다시 사용한 경우")와 집계 시작 시각 12-11 모두 그대로입니다.

**Slack 기록용 확정 요약:** 방문 통계 달력 확장 HEAD ceba0ea3에 대한 CC 3차 독립 검토 결과, 코드는 "승인"입니다(코드 단계이며 병합·배포 승인 아님, 중규모, 멈춤 조건 없음). VisitTracker 수정으로 같은 날 타이핑·클릭이 재시도 횟수를 소진하던 문제(Codex P2)가 해결됐습니다. 날짜가 바뀐 뒤 첫 조작으로 집계하는 동작과 켜둔 탭의 자동 집계 방지는 그대로 유지됩니다. 배포 스크립트는 환경값 보존, getVisitStatistics만 배포, 집계 시작 2026-12-11 유지라는 설계가 타당합니다. 다만 21행이 caa652d6..HEAD의 frontend 변경 때문에 반드시 멈추므로, "functions·firebase.json 변경 없음 + 허용 목록" 확인으로 바꾼 뒤 실행해야 합니다. 실행 전 firebase-tools의 configDir 지원 여부와 되돌리는 절차를 확인하고, 배포 후 listUsers 실측과 functions/lib dirty 정리가 필요합니다. CC는 셸 도구가 없어 git diff·빌드·테스트를 직접 실행하지 않았습니다.

(파일 수정, 배포, Slack 전송은 하지 않았습니다. 이 세션에서는 계획 파일 작성 도구도 쓸 수 없어 검토 결과를 위 본문으로만 남깁니다.)
