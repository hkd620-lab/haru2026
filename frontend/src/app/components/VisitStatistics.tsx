import { useEffect, useRef, useState } from 'react';
import { httpsCallable } from 'firebase/functions';
import { functions } from '../config/firebase';
import { isDeveloperUid } from '../utils/developerAccount';
import { useAuth } from '../contexts/AuthContext';

type Counts = { accounts: number; views: number };
export type VisitStatisticsData = {
  registeredAccounts: number | null; calendarMonth: string; calendarDays: (Counts & { date: string })[];
  today: Counts; week: Counts; total: Counts;
  days: (Counts & { date: string })[];
  collectionStartsAt: string; startedAt: string | null; checkedAt: string;
};
const readStats = httpsCallable<{ month?: string }, VisitStatisticsData>(functions, 'getVisitStatistics');
const koreaDate = (value: string) => new Date(new Date(value).getTime() + 9 * 3600_000).toISOString().slice(0, 10);
const formatTime = (value: string) => new Date(value).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' });

export function VisitStatistics() {
  const { user, loading } = useAuth();
  const [data, setData] = useState<VisitStatisticsData | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [selectedDate, setSelectedDate] = useState('');
  const generation = useRef(0);
  const refresh = async (month?: string) => {
    if (!isDeveloperUid(user?.uid) || loading) return;
    const id = ++generation.current;
    setBusy(true); setError(false);
    try { const result = await readStats(month ? { month } : {}); if (id === generation.current) setData(result.data); }
    catch { if (id === generation.current) setError(true); }
    finally { if (id === generation.current) setBusy(false); }
  };
  useEffect(() => {
    setData(null);
    void refresh();
    return () => { generation.current++; };
  }, [user?.uid, loading]);
  if (loading || !isDeveloperUid(user?.uid)) return null;
  return <section className="mt-6 rounded-xl border border-[#DCE2D7] bg-white p-4" aria-label="방문 통계">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="text-lg font-bold">방문 통계</h2>
      <button type="button" onClick={() => void refresh(data?.calendarMonth)} disabled={busy} className="rounded-lg border px-4 py-2 text-sm disabled:opacity-50">{busy ? '확인 중…' : '새로고침'}</button>
    </div>
    {error && <p role="alert" className="mt-3 text-red-700">방문 통계를 불러오지 못했습니다. 새로고침으로 다시 확인해 주세요.</p>}
    {data && <>
      <div className="mt-4 rounded-lg bg-[#F2F5EE] p-3">
        <h3 className="font-semibold">전체 가입 계정</h3>
        <p className="text-2xl font-bold">{data.registeredAccounts == null ? '확인 필요' : `${data.registeredAccounts.toLocaleString('ko-KR')}개`}</p>
        <p className="text-sm text-gray-600">현재 등록된 전체 계정 · 관리자 포함</p>
      </div>
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {([['오늘', data.today], ['최근 7일', data.week], ['누적', data.total]] as const).map(([label, counts]) => <div key={label} className="rounded-lg bg-gray-50 p-3">
          <h3 className="font-semibold">{label}</h3>
          <p>방문 계정 {counts.accounts.toLocaleString('ko-KR')}개</p><p>조회 {counts.views.toLocaleString('ko-KR')}회</p>
        </div>)}
      </div>
      {!data.startedAt && data.collectionStartsAt && Date.parse(data.checkedAt) < Date.parse(data.collectionStartsAt) && <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm">개인정보 안내 사전고지 기간입니다. {formatTime(data.collectionStartsAt)}부터 집계를 시작합니다.</p>}
      <p className="mt-3 text-sm">한국 시간 기준 · 최근 7일은 오늘 포함</p>
      <p className="text-sm">집계 시작: {data.startedAt ? formatTime(data.startedAt) : '아직 집계된 방문이 없습니다'}</p>
      <p className="text-sm">마지막 확인: {formatTime(data.checkedAt)}{error ? ' (이전 결과)' : ''}</p>
      <VisitCalendar data={data} busy={busy} selectedDate={selectedDate} onSelect={setSelectedDate} onMonth={month => void refresh(month)} />
    </>}
    <p className="mt-4 text-sm leading-relaxed text-gray-600">방문 계정 수는 해당 기간에 서비스를 이용한 로그인 계정을 중복 제거한 수입니다. 같은 계정으로 여러 기기에서 접속해도 한 번만 집계합니다. 한 사람이 여러 계정을 사용하거나 계정을 공유하면 실제 사람 수와 다를 수 있습니다.</p>
    <p className="mt-2 text-sm text-gray-600">조회 수는 로그인 후 화면을 연 횟수입니다. 화면 이동·새로고침은 포함하며 토큰 갱신·화면 재렌더링은 포함하지 않습니다. 관리자 계정은 제외합니다. 집계 시작 전 방문은 소급하지 않습니다.</p>
  </section>;
}


function VisitCalendar({ data, busy, selectedDate, onSelect, onMonth }: {
  data: VisitStatisticsData; busy: boolean; selectedDate: string;
  onSelect: (date: string) => void; onMonth: (month: string) => void;
}) {
  // Older deployed servers can still supply the recent-day list during a staged release.
  const month = data.calendarMonth ?? koreaDate(data.checkedAt).slice(0, 7);
  const rows = data.calendarDays ?? data.days.filter(row => row.date.startsWith(month));
  const first = new Date(`${month}-01T00:00:00Z`);
  const offset = first.getUTCDay();
  const shift = (amount: number) => new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + amount, 1)).toISOString().slice(0, 7);
  const start = koreaDate(data.collectionStartsAt);
  const today = koreaDate(data.checkedAt);
  const status = (date: string) => date < start ? '집계 전' : date > today ? '예정' : '집계';
  const selected = rows.find(row => row.date === selectedDate && status(row.date) === '집계') ?? rows.find(row => row.date === today && status(row.date) === '집계') ?? rows.find(row => status(row.date) === '집계');
  return <div className="mt-5">
    <h3 className="font-semibold">날짜별 방문 계정</h3>
    <div className="my-3 flex items-center justify-between gap-2">
      <button type="button" aria-label="이전 달" disabled={busy || month <= start.slice(0, 7)} onClick={() => onMonth(shift(-1))} className="rounded-lg border px-3 py-2 text-sm disabled:opacity-40">이전</button>
      <span className="font-semibold" aria-live="polite">{month.replace('-', '년 ')}월</span>
      <button type="button" aria-label="다음 달" disabled={busy || month >= today.slice(0, 7)} onClick={() => onMonth(shift(1))} className="rounded-lg border px-3 py-2 text-sm disabled:opacity-40">다음</button>
    </div>
    <div className="grid grid-cols-7 gap-1 text-center text-xs" aria-label={`${month} 방문 달력`}>
      {['일', '월', '화', '수', '목', '금', '토'].map(day => <span key={day} className="py-2 text-gray-600">{day}</span>)}
      {Array.from({length: offset}, (_, i) => <span key={`blank-${i}`} />)}
      {rows.map(row => <button type="button" key={row.date} disabled={busy || status(row.date) !== '집계'} onClick={() => onSelect(row.date)} aria-pressed={selected?.date === row.date} aria-label={`${row.date} ${status(row.date) === '집계' ? `방문 계정 ${row.accounts}개` : status(row.date)}`} className={`min-w-0 rounded-lg border py-2 disabled:text-gray-400 ${selected?.date === row.date ? 'border-[#526548] bg-[#EEF3E8]' : 'border-gray-100'}`}>
        <span className="block">{Number(row.date.slice(-2))}</span>
        <span className="mt-1 block break-all font-semibold">{status(row.date) === '집계' ? row.accounts.toLocaleString('ko-KR') : status(row.date)}</span>
      </button>)}
    </div>
    <p className="mt-2 text-xs text-gray-600">숫자는 하루 동안 방문한 계정 수입니다. 날짜를 누르면 상세 수치를 확인할 수 있습니다.</p>
    {selected && <div aria-live="polite" className="mt-3 rounded-lg bg-gray-50 p-3" aria-label="선택 날짜 상세">
      <p className="font-semibold">{selected.date}</p>
      <p>방문 계정 {selected.accounts.toLocaleString('ko-KR')}개 · 조회 {selected.views.toLocaleString('ko-KR')}회</p>
    </div>}
  </div>;
}
