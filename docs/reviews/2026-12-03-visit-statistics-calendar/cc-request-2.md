# CC 재검토 요청 (2회차)

최초 요청 cc-request.md, 이전 판정 cc-result.txt 원문을 아래에 전부 첨부. 이전 판정 “수정 후 승인” 1회. 대상 base HEAD 400f3840 + source-manifest-2.json의 미커밋 5개 파일. 읽기 전용 검토. 파일 수정·명령 실행·Slack 전송 금지. 코드 단계 판정만 요청한다.

반영: 자정 이후 타이머는 새 날짜 전송 불가, visibility/online/pointerdown/keydown 활동만 새 날짜 허용. 초기 렌더 정상 전송 유지. 테스트에 조작 없는 타이머 0회와 조작 후 1회·재활동 중복 방지 추가. 집계 전 날짜를 명시한 fixture 수정, 월 이동 request 인자/이전달 제한/실패 후 이전 데이터 유지 시험 추가. 가입 수 조회 오류는 null로 반환, UI 단위도 수정. 연말·윤년·Auth 조회 오류 테스트 추가.

검증: Functions 최종 build 성공. demo-haru-calendar Firestore test 3/3 성공. 웹 최종 build 성공(기존 큰 청크 경고). Chrome 브라우저 재검증 중. 운영 읽기 확인: 익명 로그인 anonymousEnabled=false. getVisitStatistics service account에 roles/editor가 있음. 설정/권한 변경 없음. 실제 배포 revision에서 신규 Auth 호출은 아직 미시험. 과거 자료 복원·운영 변경·Rules 변경 없음. 전체 가입 수는 모든 현재 Auth 계정으로 관리자/미인증/비활성 포함, 최종 삭제 완료 계정 제외. 순차 조회 중 계정 생성·삭제가 있으면 완전한 단일시점 수치가 아님. 증가 시 전체 Auth 순회 비용은 후속 과제.

이전 판정 원문:

# 판정: 수정 후 승인

이 판정은 코드 단계에 대한 것이고, 병합·배포 승인은 포함하지 않습니다. 서버 로직의 권한, 개인정보, 하루 한 번 집계, KST 경계 처리는 문제없습니다. 다만 브라우저 테스트에 그대로는 통과하지 못하는 단언이 하나 있고, 로그인 유지 집계의 의미에 확인할 점이 하나 있습니다.

검토 범위: 읽기 전용으로 5개 파일 전문, `visitStatsCore.ts`, `VisitStatsNotice.tsx`, `PrivacyPage.tsx`의 방문 통계 절을 읽었습니다. 이 세션에는 셸 도구가 없어 `git diff`, 빌드, 테스트를 직접 실행하지 못했습니다. 그래서 base 대비 차이는 현재 파일 내용으로 추정했습니다. 기장이 diff를 다시 대조해 주시기 바랍니다.

## 꼭 고칠 것 (승인 조건)

**1. 브라우저 테스트의 '집계 전' 단언이 실패할 가능성이 높습니다** (`frontend/test/visitStatistics.browser.cjs:60`)
```js
// 테스트 데이터: collectionStartsAt:'2026-12-01T00:00:00+09:00', calendarMonth:'2026-12'
assert((await page.$eval('body',e=>e.innerText)).includes('집계 전'));
```
- '집계 전'이라는 글자는 `VisitStatistics.tsx:81`의 `date < start`에서만 나옵니다. 사전 공지 문구와 안내 문구에는 이 글자가 없습니다(안내 문구는 "집계 시작 전"이라 일치하지 않습니다).
- 테스트 데이터의 시작일이 12-01이므로 12월 달력에는 '집계 전' 날짜가 없습니다. 이 단언은 실패하거나, 통과하더라도 아무것도 검증하지 못합니다.
- 고칠 방법: 이 단계에서 `stats.collectionStartsAt`을 12-03처럼 월 중간으로 바꿉니다. 그리고 `[aria-label="2026-12-01 집계 전"]`이 비활성인지를 직접 확인합니다.
- 함께 고칠 것: 마지막 통과 메시지의 "30 rows"를 실제 검증 내용인 31칸 달력으로 고칩니다.

**2. 화면에 켜둔 탭이 사용자 조작 없이 다음 날 방문으로 집계됩니다** (`VisitTracker.tsx:30-35, 50`)
```ts
const timer = window.setInterval(retry, 30_000);   // 화면이 보이는 동안 30초마다 실행
...
if (view.day !== koreaDay()) { ... view.sent = false; }  // 날짜가 바뀌면 새로 전송
```
- 데스크톱에서 밤새 켜둔 탭이 0시 0분 30초 무렵 자동으로 집계됩니다. 실제로 쓰지 않은 계정이 다음 날 '방문 계정'에 잡힙니다.
- 사용자가 승인한 "로그인 유지 방문 포함"은 다시 사용한 경우를 뜻한다고 봅니다. 그렇다면 날짜가 바뀐 뒤의 재전송은 아래 신호가 있을 때만 하도록 제한하는 게 맞습니다.
  - 탭이 다시 보이게 되는 전환(`visibilitychange`)
  - `online` 이벤트
  - 사용자 조작(`pointerdown`, `keydown`)
  - 30초 타이머는 같은 날 재시도에만 쓰는 방안을 권합니다.
- 조작 없는 자동 집계도 허용하기로 한다면 허대표님 확인이 필요합니다. 이 경우 통계 화면 안내 문구(`VisitStatistics.tsx:64`)에 "로그인 유지 상태로 날짜가 바뀌어 다시 이용한 경우 포함"을 추가해야 합니다.
- 브라우저 테스트(:84)는 `visibilitychange`로 날짜 변경을 검증하므로 이 동작을 드러내지 못합니다.

## 고치면 좋은 것 (승인 조건은 아님)

**3. 가입 수 조회가 실패하면 통계 전체가 실패합니다** (`visitStats.ts:87`)
- `countRegisteredAccounts()`에서 예외가 나면 방문 통계까지 모두 오류가 됩니다.
- `try/catch`로 감싸 `registeredAccounts: null`을 돌려주는 방안을 권합니다. 프론트에는 이미 `?? '확인 필요'` 처리가 있습니다.
- 그 경우 지금은 "확인 필요개"로 표시되므로 단위 '개'를 분리해야 합니다(`VisitStatistics.tsx:48`).

**4. 가입 계정 정의를 확인해야 합니다**
- `listUsers`는 Auth에 등록된 모든 사용자를 셉니다. 익명 로그인, 이메일 미인증, 비활성화, 탈퇴 유예 중인 계정도 모두 포함됩니다.
- `recordServiceView`가 `anonymous`를 별도로 제외하는 것을 보면, 운영 프로젝트에서 익명 로그인이 켜져 있을 수 있습니다. 그렇다면 '전체 가입'이 부풀려집니다.
- 운영 프로젝트의 익명 로그인 활성 여부를 확인해 주세요. 켜져 있으면 `providerData.length === 0`인 계정을 제외하거나, 화면 표기를 바꿔야 합니다.

**5. 계정 수가 늘면 조회 비용이 커집니다**
- 통계를 열 때마다 Auth 전체를 1000명 단위로 순회합니다.
- 수천 명까지는 문제없습니다. 수만 명 규모에서는 응답이 수 초~수십 초로 늘어 호출 제한 시간에 가까워집니다.
- 지금은 허용할 수 있습니다. 확장할 때 짧은 시간 캐시나 Auth 트리거 카운터로 바꾸는 과제로 기록해 두면 됩니다.

## 독립 확인 결과 (문제 없음)

| 항목 | 근거 |
|---|---|
| 권한 | 관리자 UID 확인이 `listUsers`보다 먼저 실행됨(:80). 테스트(:53-55)가 비관리자 요청 시 `listUsers`가 호출되지 않음을 검증 |
| 개인정보 | 가입 수는 숫자만 반환. 날짜별 데이터는 기존 `days/{date}`의 숫자 합계뿐. salt 노출 없음(:85 테스트) |
| 하루 한 번 집계 | 서버 `daily_accounts/{day}_{account}` 트랜잭션은 그대로 유지. 클라이언트가 같은 날 여러 번 보내도 계정 수는 1 |
| KST 경계 | `koreaDay`는 +9h 방식. 달력 날짜는 `Date.UTC(y, m, 0)`로 계산하며 윤년 테스트 있음(2024-02 → 29일) |
| 월 입력 검증 | 형식 확인, 미래 월 거부, `null`·숫자·경로형 입력 거부. 인자 없음/`{}`이면 현재 월 |
| 집계 전·미래 날짜 | 해당 날짜 버튼 비활성. 이전 달 이동은 시작 월에서 막힘(과거 복원 금지 준수) |
| 월 이동 오류 | 늦게 온 응답은 generation 번호로 무시. 오류가 나도 이전 데이터와 "(이전 결과)" 표시 유지 |
| 기존 API 호환 | `days`·`today`·`week`·`total` 유지. 프론트에 `calendarDays ?? days` 대체 처리 있음 |
| Rules·리전·기록 경로 | `asia-northeast3` 유지. Rules 변경 없음. `users/{uid}/records`는 건드리지 않음 |
| 320px 화면 | 7칸 격자는 약 37px 폭이어서 WCAG 2.2 최소 크기(24px)를 넘음. 비활성 버튼은 대비 기준 예외 |

## 검증에서 빠진 것

- **월 이동이 실제로 검증되지 않았습니다.** 테스트 데이터에서는 시작 월과 이번 달이 모두 12월이라 이전·다음 버튼이 둘 다 비활성입니다. 시작일 11월, 현재 12월 데이터로 아래를 확인하는 단계가 필요합니다.
  - 다음 호출에 `month` 인자가 실려 가는지
  - 월 이동 실패 시 이전 결과가 유지되는지
  - 늦게 도착한 응답을 무시하는지
- 에뮬레이터에 연말 경계 테스트가 없습니다. `now=2026-12-31T15:00Z`일 때 `'2027-01'` 요청이 허용되는지 확인하면 됩니다.
- `listUsers` 실패 시 동작을 검증하는 테스트가 없습니다(3번을 반영할 경우).
- 운영 Functions 서비스 계정에 Auth 사용자 조회 권한이 있는지 실측해야 합니다. 합성 데이터로 대체한 테스트로는 확인되지 않습니다.

## 변경 규모와 멈춤 조건

- **규모: 중규모.** 관리자 전용 컴포넌트와 callable 인자를 확장했고, 라우터·홈 화면·인증 정책·모델 변경은 없습니다.
- **멈춤 조건: 해당 없음.** 단, 2번에서 자동 집계를 허용하기로 하면 집계 의미가 사용자 승인 범위와 같은지 허대표님 확인이 필요합니다.

## 배포 전 필요한 것

1. 1번과 2번을 수정하고, 브라우저 테스트 전체 통과 로그를 남깁니다.
2. 월 이동·연말 경계 테스트를 추가하고, 에뮬레이터 테스트를 재실행합니다.
3. 운영 Auth의 익명 로그인 여부와 서비스 계정의 `listUsers` 권한을 확인합니다.
4. 수정한 내용은 구현에 참여하지 않은 검토자가 다시 검토합니다.

**Slack 기록용 확정 요약:** 방문 통계 달력 확장(base 400f3840 + 미커밋 5개 파일)에 대한 CC 독립 검토 결과는 "수정 후 승인"입니다. 승인 조건은 ① 브라우저 테스트 '집계 전' 단언 수정 ② 켜둔 탭이 사용자 조작 없이 자정 직후 자동 집계되는 문제의 수정 또는 허대표님 확인입니다. 권고 사항은 ③ 가입 수 조회 실패 시 통계 전체 실패 방지 ④ 익명 계정 포함 여부 확인 ⑤ 월 이동·연말 경계 검증 추가입니다. 권한·개인정보·하루 한 번 집계·KST·Rules·리전에는 이상이 없습니다. CC는 셸 도구가 없어 빌드와 테스트를 직접 실행하지 않았습니다.

(이 세션에서는 Slack과 계획 파일 기록이 불가능해 위 요약만 남깁니다.)


최종 diff 원문:
```diff
diff --git a/frontend/src/app/components/VisitStatistics.tsx b/frontend/src/app/components/VisitStatistics.tsx
index 6244ee59..9a09cc2f 100644
--- a/frontend/src/app/components/VisitStatistics.tsx
+++ b/frontend/src/app/components/VisitStatistics.tsx
@@ -6,11 +6,12 @@ import { useAuth } from '../contexts/AuthContext';

 type Counts = { accounts: number; views: number };
 export type VisitStatisticsData = {
+  registeredAccounts: number | null; calendarMonth: string; calendarDays: (Counts & { date: string })[];
   today: Counts; week: Counts; total: Counts;
   days: (Counts & { date: string })[];
   collectionStartsAt: string; startedAt: string | null; checkedAt: string;
 };
-const readStats = httpsCallable<Record<string, never>, VisitStatisticsData>(functions, 'getVisitStatistics');
+const readStats = httpsCallable<{ month?: string }, VisitStatisticsData>(functions, 'getVisitStatistics');
 const koreaDate = (value: string) => new Date(new Date(value).getTime() + 9 * 3600_000).toISOString().slice(0, 10);
 const formatTime = (value: string) => new Date(value).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' });

@@ -19,12 +20,13 @@ export function VisitStatistics() {
   const [data, setData] = useState<VisitStatisticsData | null>(null);
   const [busy, setBusy] = useState(false);
   const [error, setError] = useState(false);
+  const [selectedDate, setSelectedDate] = useState('');
   const generation = useRef(0);
-  const refresh = async () => {
+  const refresh = async (month?: string) => {
     if (!isDeveloperUid(user?.uid) || loading) return;
     const id = ++generation.current;
     setBusy(true); setError(false);
-    try { const result = await readStats({}); if (id === generation.current) setData(result.data); }
+    try { const result = await readStats(month ? { month } : {}); if (id === generation.current) setData(result.data); }
     catch { if (id === generation.current) setError(true); }
     finally { if (id === generation.current) setBusy(false); }
   };
@@ -37,10 +39,15 @@ export function VisitStatistics() {
   return <section className="mt-6 rounded-xl border border-[#DCE2D7] bg-white p-4" aria-label="방문 통계">
     <div className="flex flex-wrap items-center justify-between gap-3">
       <h2 className="text-lg font-bold">방문 통계</h2>
-      <button type="button" onClick={() => void refresh()} disabled={busy} className="rounded-lg border px-4 py-2 text-sm disabled:opacity-50">{busy ? '확인 중…' : '새로고침'}</button>
+      <button type="button" onClick={() => void refresh(data?.calendarMonth)} disabled={busy} className="rounded-lg border px-4 py-2 text-sm disabled:opacity-50">{busy ? '확인 중…' : '새로고침'}</button>
     </div>
     {error && <p role="alert" className="mt-3 text-red-700">방문 통계를 불러오지 못했습니다. 새로고침으로 다시 확인해 주세요.</p>}
     {data && <>
+      <div className="mt-4 rounded-lg bg-[#F2F5EE] p-3">
+        <h3 className="font-semibold">전체 가입 계정</h3>
+        <p className="text-2xl font-bold">{data.registeredAccounts == null ? '확인 필요' : `${data.registeredAccounts.toLocaleString('ko-KR')}개`}</p>
+        <p className="text-sm text-gray-600">현재 등록된 전체 계정 · 관리자 포함</p>
+      </div>
       <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
         {([['오늘', data.today], ['최근 7일', data.week], ['누적', data.total]] as const).map(([label, counts]) => <div key={label} className="rounded-lg bg-gray-50 p-3">
           <h3 className="font-semibold">{label}</h3>
@@ -51,11 +58,47 @@ export function VisitStatistics() {
       <p className="mt-3 text-sm">한국 시간 기준 · 최근 7일은 오늘 포함</p>
       <p className="text-sm">집계 시작: {data.startedAt ? formatTime(data.startedAt) : '아직 집계된 방문이 없습니다'}</p>
       <p className="text-sm">마지막 확인: {formatTime(data.checkedAt)}{error ? ' (이전 결과)' : ''}</p>
-      <h3 className="mt-5 font-semibold">최근 30일</h3>
-      <table className="mt-2 w-full text-sm"><thead><tr className="border-b"><th className="py-2 text-left">날짜</th><th>방문 계정</th><th>조회 수</th></tr></thead>
-        <tbody>{[...data.days].reverse().map(row => <tr key={row.date} className="border-b"><td className="py-2">{row.date}</td><td className="text-center">{data.startedAt && row.date >= koreaDate(data.startedAt) ? `${row.accounts.toLocaleString('ko-KR')}개` : '집계 전'}</td><td className="text-center">{data.startedAt && row.date >= koreaDate(data.startedAt) ? `${row.views.toLocaleString('ko-KR')}회` : '집계 전'}</td></tr>)}</tbody></table>
+      <VisitCalendar data={data} busy={busy} selectedDate={selectedDate} onSelect={setSelectedDate} onMonth={month => void refresh(month)} />
     </>}
     <p className="mt-4 text-sm leading-relaxed text-gray-600">방문 계정 수는 해당 기간에 서비스를 이용한 로그인 계정을 중복 제거한 수입니다. 같은 계정으로 여러 기기에서 접속해도 한 번만 집계합니다. 한 사람이 여러 계정을 사용하거나 계정을 공유하면 실제 사람 수와 다를 수 있습니다.</p>
     <p className="mt-2 text-sm text-gray-600">조회 수는 로그인 후 화면을 연 횟수입니다. 화면 이동·새로고침은 포함하며 토큰 갱신·화면 재렌더링은 포함하지 않습니다. 관리자 계정은 제외합니다. 집계 시작 전 방문은 소급하지 않습니다.</p>
   </section>;
 }
+
+
+function VisitCalendar({ data, busy, selectedDate, onSelect, onMonth }: {
+  data: VisitStatisticsData; busy: boolean; selectedDate: string;
+  onSelect: (date: string) => void; onMonth: (month: string) => void;
+}) {
+  // Older deployed servers can still supply the recent-day list during a staged release.
+  const month = data.calendarMonth ?? koreaDate(data.checkedAt).slice(0, 7);
+  const rows = data.calendarDays ?? data.days.filter(row => row.date.startsWith(month));
+  const first = new Date(`${month}-01T00:00:00Z`);
+  const offset = first.getUTCDay();
+  const shift = (amount: number) => new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + amount, 1)).toISOString().slice(0, 7);
+  const start = koreaDate(data.collectionStartsAt);
+  const today = koreaDate(data.checkedAt);
+  const status = (date: string) => date < start ? '집계 전' : date > today ? '예정' : '집계';
+  const selected = rows.find(row => row.date === selectedDate && status(row.date) === '집계') ?? rows.find(row => row.date === today && status(row.date) === '집계') ?? rows.find(row => status(row.date) === '집계');
+  return <div className="mt-5">
+    <h3 className="font-semibold">날짜별 방문 계정</h3>
+    <div className="my-3 flex items-center justify-between gap-2">
+      <button type="button" aria-label="이전 달" disabled={busy || month <= start.slice(0, 7)} onClick={() => onMonth(shift(-1))} className="rounded-lg border px-3 py-2 text-sm disabled:opacity-40">이전</button>
+      <span className="font-semibold" aria-live="polite">{month.replace('-', '년 ')}월</span>
+      <button type="button" aria-label="다음 달" disabled={busy || month >= today.slice(0, 7)} onClick={() => onMonth(shift(1))} className="rounded-lg border px-3 py-2 text-sm disabled:opacity-40">다음</button>
+    </div>
+    <div className="grid grid-cols-7 gap-1 text-center text-xs" aria-label={`${month} 방문 달력`}>
+      {['일', '월', '화', '수', '목', '금', '토'].map(day => <span key={day} className="py-2 text-gray-600">{day}</span>)}
+      {Array.from({length: offset}, (_, i) => <span key={`blank-${i}`} />)}
+      {rows.map(row => <button type="button" key={row.date} disabled={busy || status(row.date) !== '집계'} onClick={() => onSelect(row.date)} aria-pressed={selected?.date === row.date} aria-label={`${row.date} ${status(row.date) === '집계' ? `방문 계정 ${row.accounts}개` : status(row.date)}`} className={`min-w-0 rounded-lg border py-2 disabled:text-gray-400 ${selected?.date === row.date ? 'border-[#526548] bg-[#EEF3E8]' : 'border-gray-100'}`}>
+        <span className="block">{Number(row.date.slice(-2))}</span>
+        <span className="mt-1 block break-all font-semibold">{status(row.date) === '집계' ? row.accounts.toLocaleString('ko-KR') : status(row.date)}</span>
+      </button>)}
+    </div>
+    <p className="mt-2 text-xs text-gray-600">숫자는 하루 동안 방문한 계정 수입니다. 날짜를 누르면 상세 수치를 확인할 수 있습니다.</p>
+    {selected && <div aria-live="polite" className="mt-3 rounded-lg bg-gray-50 p-3" aria-label="선택 날짜 상세">
+      <p className="font-semibold">{selected.date}</p>
+      <p>방문 계정 {selected.accounts.toLocaleString('ko-KR')}개 · 조회 {selected.views.toLocaleString('ko-KR')}회</p>
+    </div>}
+  </div>;
+}
diff --git a/frontend/src/app/components/VisitTracker.tsx b/frontend/src/app/components/VisitTracker.tsx
index 01001491..96734ced 100644
--- a/frontend/src/app/components/VisitTracker.tsx
+++ b/frontend/src/app/components/VisitTracker.tsx
@@ -7,24 +7,33 @@ import { auth, functions } from '../config/firebase';

 // Auth/redirect screens are not service views. Query/hash changes and rerenders are not new screens.
 const excluded = new Set(['/login', '/auth/callback', '/email-verification']);
+const koreaDay = () => new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10);
 const sendView = httpsCallable(functions, 'recordServiceView');

 export function VisitTracker() {
   const { user, loading } = useAuth();
   const { pathname } = useLocation();
-  const current = useRef<{ key: string; id: string; openedPerf: number; sent: boolean; pending: boolean; attempts: number } | null>(null);
+  const current = useRef<{ key: string; day: string; id: string; openedPerf: number; sent: boolean; pending: boolean; attempts: number } | null>(null);
   useEffect(() => {
     if (loading || !user || (user.providerIds?.includes('password') && user.emailVerified === false) || excluded.has(pathname)) { current.current = null; return; }
     const key = `${user.uid}:${pathname}`;
     if (current.current?.key !== key) {
       const id = createViewId();
       if (!id) return;
-      current.current = { key, id, openedPerf: performance.now(), sent: false, pending: false, attempts: 0 };
+      current.current = { key, day: koreaDay(), id, openedPerf: performance.now(), sent: false, pending: false, attempts: 0 };
     }
     const view = current.current;
     let disposed = false;
-    const send = async () => {
-      if (disposed || document.visibilityState !== 'visible' || view.sent || view.pending || view.attempts >= 5 || auth.currentUser?.uid !== user.uid) return;
+    const send = async (allowNewDay = false) => {
+      if (disposed || document.visibilityState !== 'visible' || view.pending || auth.currentUser?.uid !== user.uid) return;
+      // Retained tabs count again when used on a new KST date.
+      if (view.day !== koreaDay()) {
+        if (!allowNewDay) return;
+        const id = createViewId();
+        if (!id) return;
+        view.day = koreaDay(); view.id = id; view.openedPerf = performance.now(); view.sent = false; view.attempts = 0;
+      }
+      if (view.sent || view.attempts >= 5) return;
       view.pending = true;
       view.attempts++;
       try { await sendView({ viewId: view.id, ageMs: Math.max(0, Math.floor(performance.now() - view.openedPerf)) }); view.sent = true; }
@@ -35,17 +44,22 @@ export function VisitTracker() {
       finally { view.pending = false; }
     };
     // Let route redirects settle before counting a rendered service screen.
-    const initial = window.setTimeout(() => { void send(); }, 300);
+    const initial = window.setTimeout(() => { void send(true); }, 300);
     const retry = () => { void send(); };
-    document.addEventListener('visibilitychange', retry);
-    window.addEventListener('online', retry);
+    const activity = () => { void send(true); };
+    document.addEventListener('visibilitychange', activity);
+    window.addEventListener('online', activity);
+    window.addEventListener('pointerdown', activity);
+    window.addEventListener('keydown', activity);
     const timer = window.setInterval(retry, 30_000);
     return () => {
       disposed = true;
       clearInterval(timer);
       clearTimeout(initial);
-      document.removeEventListener('visibilitychange', retry);
-      window.removeEventListener('online', retry);
+      document.removeEventListener('visibilitychange', activity);
+      window.removeEventListener('online', activity);
+      window.removeEventListener('pointerdown', activity);
+      window.removeEventListener('keydown', activity);
     };
   }, [user?.uid, user?.emailVerified, user?.providerIds?.join(','), loading, pathname]);
   return null;
diff --git a/frontend/test/visitStatistics.browser.cjs b/frontend/test/visitStatistics.browser.cjs
index 6a137375..48502f11 100644
--- a/frontend/test/visitStatistics.browser.cjs
+++ b/frontend/test/visitStatistics.browser.cjs
@@ -17,7 +17,7 @@ const puppeteer = require('../../functions/node_modules/puppeteer');
     import {VisitStatistics} from './src/app/components/VisitStatistics';
     Object.defineProperty(crypto,'randomUUID',{value:undefined});
     window.uid='${admin}'; window.calls=[]; window.fail=false;window.verified=true;window.providers=[];window.viewError=null;
-    window.stats={collectionStartsAt:'2026-12-01T00:00:00+09:00',today:{accounts:15,views:20},week:{accounts:25,views:50},total:{accounts:30,views:100},startedAt:'2026-12-01T15:00:00Z',checkedAt:'2026-12-03T03:00:00Z',days:Array.from({length:30},(_,i)=>({date:new Date(Date.UTC(2026,10,4+i)).toISOString().slice(0,10),accounts:15,views:20}))};
+    window.stats={registeredAccounts:1234,calendarMonth:'2026-12',calendarDays:Array.from({length:31},(_,i)=>({date:'2026-12-'+String(i+1).padStart(2,'0'),accounts:i===2?15:0,views:i===2?20:0})),collectionStartsAt:'2026-12-02T00:00:00+09:00',today:{accounts:15,views:20},week:{accounts:25,views:50},total:{accounts:30,views:100},startedAt:'2026-12-01T15:00:00Z',checkedAt:'2026-12-03T03:00:00Z',days:Array.from({length:30},(_,i)=>({date:new Date(Date.UTC(2026,10,4+i)).toISOString().slice(0,10),accounts:15,views:20}))};
     const root=createRoot(document.getElementById('root'));
     function Screen(){window.navigate=useNavigate();const {pathname}=useLocation();useEffect(()=>{if(pathname==='/redirect')window.navigate('/v2',{replace:true})},[pathname]); return <><VisitStatsNotice/><VisitTracker/><VisitStatistics/></>}
     window.render=()=>root.render(<StrictMode><MemoryRouter initialEntries={['/v2']}><Screen/></MemoryRouter></StrictMode>);
@@ -25,7 +25,7 @@ const puppeteer = require('../../functions/node_modules/puppeteer');
       b.onResolve({filter:/contexts\/AuthContext$/},()=>({path:'auth',namespace:'mock'}));
       b.onResolve({filter:/config\/firebase$/},()=>({path:'config',namespace:'mock'}));
       b.onResolve({filter:/^firebase\/functions$/},()=>({path:'calls',namespace:'mock'}));
-      b.onLoad({filter:/.*/,namespace:'mock'},({path:p})=>({contents:p==='auth'?`export const useAuth=()=>({user:window.uid?{uid:window.uid,emailVerified:window.verified,providerIds:window.providers}:null,loading:false});`:p==='config'?`export const functions={};export const auth={get currentUser(){return window.uid?{uid:window.uid}:null}};`:`export const httpsCallable=(_,name)=>async data=>{window.calls.push({name,data});if(name==='getVisitStatistics'){if(window.fail)throw Error('offline');return {data:window.stats}}if(window.viewError)throw {code:window.viewError};return {data:{recorded:true}}};`,loader:'js'}));
+      b.onLoad({filter:/.*/,namespace:'mock'},({path:p})=>({contents:p==='auth'?`export const useAuth=()=>({user:window.uid?{uid:window.uid,emailVerified:window.verified,providerIds:window.providers}:null,loading:false});`:p==='config'?`export const functions={};export const auth={get currentUser(){return window.uid?{uid:window.uid}:null}};`:`export const httpsCallable=(_,name)=>async data=>{window.calls.push({name,data});if(name==='getVisitStatistics'){if(window.fail)throw Error('offline');const stats=window.stats;if(data.month){const [y,m]=data.month.split('-').map(Number);return {data:{...stats,calendarMonth:data.month,calendarDays:Array.from({length:new Date(Date.UTC(y,m,0)).getUTCDate()},(_,i)=>({date:data.month+'-'+String(i+1).padStart(2,'0'),accounts:7,views:9}))}}}return {data:stats}}if(window.viewError)throw {code:window.viewError};return {data:{recorded:true}}};`,loader:'js'}));
     }}] });
   const assets=path.join(root,'dist/assets');
   const css = readdirSync(assets).filter(f=>f.endsWith('.css')).map(f=>readFileSync(path.join(assets,f),'utf8')).join('\n');
@@ -35,16 +35,42 @@ const puppeteer = require('../../functions/node_modules/puppeteer');
   try {
     browser=await puppeteer.launch({headless:true,...(process.env.PUPPETEER_EXECUTABLE_PATH?{executablePath:process.env.PUPPETEER_EXECUTABLE_PATH}:{})});
     const page=await browser.newPage();
-    await page.evaluateOnNewDocument(()=>{window.__visitTestNow=Date.parse('2026-12-03T03:00:00Z');Date.now=()=>window.__visitTestNow});
+    await page.evaluateOnNewDocument(()=>{window.__visitTestNow=Date.parse('2026-12-03T03:00:00Z');Date.now=()=>window.__visitTestNow;const interval=window.setInterval;window.setInterval=(fn,ms)=>{if(ms===30000)window.dailyRetry=fn;return interval(fn,ms)}});
     await page.goto(`http://127.0.0.1:${server.address().port}`,{waitUntil:'networkidle0'});
-    await page.waitForSelector('table');
+    await page.waitForSelector('[aria-label="2026-12 방문 달력"]');
     assert.equal(await page.$eval('[aria-label="방문 통계 사전 공지"] a', e=>e.getAttribute('href')),'/privacy#visit-statistics');
     for(const width of [320,390,1280]){
       await page.setViewport({width,height:900});
       assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth), `overflow at ${width}`);
       assert((await page.$eval('body',e=>e.innerText)).includes('방문 계정 15개'));
     }
-    assert.equal(await page.$$eval('tbody tr',r=>r.length),30);
+    assert((await page.$eval('body',e=>e.innerText)).includes('1,234개'));
+    assert.equal(await page.$$eval('[aria-label="2026-12 방문 달력"] button',r=>r.length),31);
+    await page.click('[aria-label="2026-12-02 방문 계정 0개"]');
+    assert((await page.$eval('[aria-label="선택 날짜 상세"]',e=>e.innerText)).includes('조회 0회'));
+    await page.click('[aria-label="2026-12-03 방문 계정 15개"]');
+    assert((await page.$eval('[aria-label="선택 날짜 상세"]',e=>e.innerText)).includes('조회 20회'));
+    assert(await page.$eval('[aria-label="2026-12-04 예정"]',e=>e.disabled));
+    assert(await page.$eval('[aria-label="2026-12-01 집계 전"]',e=>e.disabled));
+    await page.evaluate(()=>{stats.checkedAt='2027-01-03T03:00:00Z';stats.calendarMonth='2027-01';stats.calendarDays=Array.from({length:31},(_,i)=>({date:'2027-01-'+String(i+1).padStart(2,'0'),accounts:3,views:4}));document.querySelector('button').click()});
+    await page.waitForSelector('[aria-label="2027-01 방문 달력"]');
+    await page.click('[aria-label="이전 달"]');
+    await page.waitForSelector('[aria-label="2026-12 방문 달력"]');
+    assert(await page.evaluate(()=>calls.some(c=>c.name==='getVisitStatistics'&&c.data.month==='2026-12')));
+    assert(await page.$eval('[aria-label="이전 달"]',e=>e.disabled));
+    await page.click('[aria-label="다음 달"]');
+    await page.waitForSelector('[aria-label="2027-01 방문 달력"]');
+    await page.evaluate(()=>{fail=true});
+    await page.click('[aria-label="이전 달"]');
+    await page.waitForSelector('[role=alert]');
+    assert(await page.$('[aria-label="2027-01 방문 달력"]'));
+    assert((await page.$eval('body',e=>e.innerText)).includes('(이전 결과)'));
+    await page.evaluate(()=>{fail=false});
+    await page.click('[aria-label="이전 달"]');
+    await page.waitForSelector('[aria-label="2026-12 방문 달력"]');
+    await page.evaluate(()=>{stats.registeredAccounts=null;stats.calendarMonth='2026-12';stats.checkedAt='2026-12-03T03:00:00Z';document.querySelector('button').click()});
+    await page.waitForFunction(()=>document.body.innerText.includes('확인 필요'));
+    assert(!(await page.$eval('body',e=>e.innerText)).includes('확인 필요개'));
     await page.evaluate(()=>{__visitTestNow=Date.parse('2026-12-10T14:59:59.999Z');render()});
     await page.waitForSelector('[aria-label="방문 통계 사전 공지"]');
     await page.evaluate(()=>{__visitTestNow=Date.parse('2026-12-10T15:00:00Z');render()});
@@ -74,6 +100,16 @@ const puppeteer = require('../../functions/node_modules/puppeteer');
     await page.waitForSelector('[role=alert]');
     await page.evaluate(()=>{uid='ordinary';render()});
     await page.waitForFunction(()=>!document.querySelector('[aria-label="방문 통계"]'));
+    await new Promise(r=>setTimeout(r,400));
+    const retainedBefore = await count();
+    await page.evaluate(()=>{__visitTestNow=Date.parse('2026-12-03T15:00:00Z');dailyRetry()});
+    await new Promise(r=>setTimeout(r,100));
+    assert.equal(await count(),retainedBefore,'idle tab does not count a new day');
+    await page.evaluate(()=>window.dispatchEvent(new Event('pointerdown')));
+    await page.waitForFunction(n=>calls.filter(c=>c.name==='recordServiceView').length===n,{},retainedBefore+1);
+    await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
+    await new Promise(r=>setTimeout(r,100));
+    assert.equal(await count(),retainedBefore+1,'retained tab counts new KST day once');
     const reads=await page.evaluate(()=>calls.filter(c=>c.name==='getVisitStatistics').length);
     const beforeUnverified = await count();
     await page.evaluate(()=>{uid='unverified';providers=['password'];verified=false;render()});
@@ -94,6 +130,6 @@ const puppeteer = require('../../functions/node_modules/puppeteer');
     await page.evaluate(()=>{uid=null;render()});
     await new Promise(r=>setTimeout(r,100));
     assert.equal(await page.evaluate(()=>calls.filter(c=>c.name==='getVisitStatistics').length),reads);
-    console.log('PASS: 320/390/1280 layout, 30 rows, pre-start dates, refresh error, admin UI, StrictMode/rerender/route/background/redirect tracking, UUID fallback, unverified exclusion, permanent/transient retry bounds');
+    console.log('PASS: 320/390/1280 layout, 31 calendar cells, retained login day rollover/activity/idle, pre-start dates, refresh error, admin UI, StrictMode/rerender/route/background/redirect tracking, UUID fallback, unverified exclusion, permanent/transient retry bounds');
   } finally {if(browser)await browser.close();await new Promise(r=>server.close(r));}
 })().catch(e=>{console.error(e);process.exitCode=1});
diff --git a/functions/src/visitStats.ts b/functions/src/visitStats.ts
index 8a4b8cd1..7104f795 100644
--- a/functions/src/visitStats.ts
+++ b/functions/src/visitStats.ts
@@ -63,21 +63,47 @@ export async function recordVisit(uid: string, viewId: unknown, now = new Date()
   });
 }

-export async function readVisitStats(uid: string | undefined, now = new Date()) {
+// Count current Auth registrations, including administrators; return no account details.
+export async function countRegisteredAccounts(): Promise<number> {
+  let count = 0;
+  let pageToken: string | undefined;
+  do {
+    const page = await admin.auth().listUsers(1000, pageToken);
+    count += page.users.length;
+    pageToken = page.pageToken;
+  } while (pageToken);
+  return count;
+}
+
+export async function readVisitStats(uid: string | undefined, now = new Date(), month?: unknown) {
   if (!uid) throw new HttpsError('unauthenticated', '로그인이 필요합니다.');
   if (uid !== INTERNAL_ADMIN_UID) throw new HttpsError('permission-denied', '관리자만 확인할 수 있습니다.');
+  const calendarMonth = month === undefined ? koreaDay(now).slice(0, 7) : month;
+  if (typeof calendarMonth !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(calendarMonth) || calendarMonth < '2000-01' || calendarMonth > koreaDay(now).slice(0, 7)) {
+    throw new HttpsError('invalid-argument', '조회할 월을 확인해 주세요.');
+  }
+  const [year, monthNumber] = calendarMonth.split('-').map(Number);
+  const calendarDates = Array.from({ length: new Date(Date.UTC(year, monthNumber, 0)).getUTCDate() }, (_, i) => `${calendarMonth}-${String(i + 1).padStart(2, '0')}`);
+  // An Auth outage must not hide the independently stored visit aggregates.
+  const registeredAccounts = await countRegisteredAccounts().catch(() => null);
   const ref = root();
   const days = recentDays(now, 30);
   // A single read-only transaction gives summary, unique accounts and daily rows one snapshot.
   return admin.firestore().runTransaction(async tx => {
     const summary = await tx.get(ref);
     const daily = await tx.get(ref.collection('days').where(admin.firestore.FieldPath.documentId(), '>=', days[0]).where(admin.firestore.FieldPath.documentId(), '<=', days[29]));
+    const calendar = await tx.get(ref.collection('days').where(admin.firestore.FieldPath.documentId(), '>=', calendarDates[0]).where(admin.firestore.FieldPath.documentId(), '<=', calendarDates[calendarDates.length - 1]));
     const weekly = await tx.get(ref.collection('accounts').where('lastDay', '>=', days[23]).count());
     const rows = days.map(date => {
       const d = daily.docs.find(item => item.id === date)?.data();
       return { date, accounts: d?.accounts ?? 0, views: d?.views ?? 0 };
     });
     return {
+      registeredAccounts, calendarMonth,
+      calendarDays: calendarDates.map(date => {
+        const row = calendar.docs.find(item => item.id === date)?.data();
+        return { date, accounts: row?.accounts ?? 0, views: row?.views ?? 0 };
+      }),
       today: rows[29],
       week: { accounts: weekly.data().count, views: rows.slice(-7).reduce((sum, row) => sum + row.views, 0) },
       total: { accounts: summary.data()?.accounts ?? 0, views: summary.data()?.views ?? 0 },
@@ -94,4 +120,4 @@ export const recordServiceView = onCall(options, request => {
   if (typeof request.data?.ageMs !== 'number') throw new HttpsError('invalid-argument', '화면 시각이 필요합니다.');
   return recordVisit(request.auth.uid, request.data?.viewId, new Date(), request.data.ageMs);
 });
-export const getVisitStatistics = onCall(options, request => readVisitStats(request.auth?.uid));
+export const getVisitStatistics = onCall(options, request => readVisitStats(request.auth?.uid, new Date(), request.data?.month));
diff --git a/functions/test/visitStats.emulator.test.cjs b/functions/test/visitStats.emulator.test.cjs
index 81700dc7..678f17e1 100644
--- a/functions/test/visitStats.emulator.test.cjs
+++ b/functions/test/visitStats.emulator.test.cjs
@@ -10,6 +10,13 @@ const { recordVisit, readVisitStats, recordServiceView, getVisitStatistics } = r
 const { deleteVisitStatsForAccount, VISIT_RECEIPTS, VISIT_LIMITS, VISIT_DAILY_ACCOUNTS } = require('../lib/visitStatsRetention');
 const { INTERNAL_ADMIN_UID: ADMIN } = require('../lib/internalEntitlements');
 const { koreaDay, pseudonym } = require('../lib/visitStatsCore');
+let listCalls = [];
+let authUnavailable = false;
+admin.auth().listUsers = async (size, token) => {
+  listCalls.push({size,token});
+  if (authUnavailable) throw Error("synthetic Auth outage");
+  return token ? {users:[{uid:'admin'}]} : {users:[{uid:'one'},{uid:'two'}],pageToken:'next'};
+};
 const db = admin.firestore();
 const ref = db.doc('privateVisitStats/v1');
 const now = new Date('2026-12-03T03:00:00Z');
@@ -35,6 +42,25 @@ test('account deduplication, receipts, KST boundaries, exclusions, authorization
   assert.deepEqual(s.total, { accounts: 2, views: 3 });
   assert.equal(s.today.accounts, 2);
   assert.equal(s.days.length, 30);
+  assert.equal(s.registeredAccounts,3);
+  assert.deepEqual(listCalls.slice(-2),[{size:1000,token:undefined},{size:1000,token:'next'}]);
+  assert.equal(s.calendarMonth,'2026-12');
+  assert.equal(s.calendarDays.length,31);
+  assert.deepEqual(s.calendarDays[2],{date:'2026-12-03',accounts:2,views:3});
+  const november = await readVisitStats(ADMIN,now,'2026-11');
+  assert.equal(november.calendarDays.length,30);
+  assert(november.calendarDays.every(row=>row.accounts===0 && row.views===0));
+  assert.equal((await readVisitStats(ADMIN,now,'2024-02')).calendarDays.length,29);
+  for(const month of ['2026-13','2027-01','../bad',123,null]) await assert.rejects(readVisitStats(ADMIN,now,month),{code:'invalid-argument'});
+  assert.equal((await readVisitStats(ADMIN,new Date('2026-12-31T15:00:00Z'),'2027-01')).calendarDays.length,31);
+  authUnavailable = true;
+  const degraded = await readVisitStats(ADMIN,now);
+  assert.equal(degraded.registeredAccounts,null);
+  assert.deepEqual(degraded.total,s.total);
+  authUnavailable = false;
+  const callsBefore = listCalls.length;
+  await assert.rejects(readVisitStats('ordinary',now,'2026-12'),{code:'permission-denied'});
+  assert.equal(listCalls.length,callsBefore);
   const direct = await fetch(`http://${process.env.FIRESTORE_EMULATOR_HOST}/v1/projects/${process.env.GCLOUD_PROJECT}/databases/(default)/documents/privateVisitStats/v1`);
   assert.equal(direct.status,403,'client direct statistics access must be denied by existing Rules');
   const next = new Date('2026-12-03T15:00:00Z');

```
