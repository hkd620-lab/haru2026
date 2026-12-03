import { useEffect, useRef, useState } from 'react';
import { httpsCallable } from 'firebase/functions';
import { functions } from '../config/firebase';
import { isDeveloperUid } from '../utils/developerAccount';
import { useAuth } from '../contexts/AuthContext';

type Counts = { accounts: number; views: number };
export type VisitStatisticsData = {
  today: Counts; week: Counts; total: Counts;
  days: (Counts & { date: string })[];
  collectionStartsAt: string; startedAt: string | null; checkedAt: string;
};
const readStats = httpsCallable<Record<string, never>, VisitStatisticsData>(functions, 'getVisitStatistics');
const koreaDate = (value: string) => new Date(new Date(value).getTime() + 9 * 3600_000).toISOString().slice(0, 10);
const formatTime = (value: string) => new Date(value).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' });

export function VisitStatistics() {
  const { user, loading } = useAuth();
  const [data, setData] = useState<VisitStatisticsData | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const generation = useRef(0);
  const refresh = async () => {
    if (!isDeveloperUid(user?.uid) || loading) return;
    const id = ++generation.current;
    setBusy(true); setError(false);
    try { const result = await readStats({}); if (id === generation.current) setData(result.data); }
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
      <button type="button" onClick={() => void refresh()} disabled={busy} className="rounded-lg border px-4 py-2 text-sm disabled:opacity-50">{busy ? '확인 중…' : '새로고침'}</button>
    </div>
    {error && <p role="alert" className="mt-3 text-red-700">방문 통계를 불러오지 못했습니다. 새로고침으로 다시 확인해 주세요.</p>}
    {data && <>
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
      <h3 className="mt-5 font-semibold">최근 30일</h3>
      <table className="mt-2 w-full text-sm"><thead><tr className="border-b"><th className="py-2 text-left">날짜</th><th>방문 계정</th><th>조회 수</th></tr></thead>
        <tbody>{[...data.days].reverse().map(row => <tr key={row.date} className="border-b"><td className="py-2">{row.date}</td><td className="text-center">{data.startedAt && row.date >= koreaDate(data.startedAt) ? `${row.accounts.toLocaleString('ko-KR')}개` : '집계 전'}</td><td className="text-center">{data.startedAt && row.date >= koreaDate(data.startedAt) ? `${row.views.toLocaleString('ko-KR')}회` : '집계 전'}</td></tr>)}</tbody></table>
    </>}
    <p className="mt-4 text-sm leading-relaxed text-gray-600">방문 계정 수는 해당 기간에 서비스를 이용한 로그인 계정을 중복 제거한 수입니다. 같은 계정으로 여러 기기에서 접속해도 한 번만 집계합니다. 한 사람이 여러 계정을 사용하거나 계정을 공유하면 실제 사람 수와 다를 수 있습니다.</p>
    <p className="mt-2 text-sm text-gray-600">조회 수는 로그인 후 화면을 연 횟수입니다. 화면 이동·새로고침은 포함하며 토큰 갱신·화면 재렌더링은 포함하지 않습니다. 관리자 계정은 제외합니다. 집계 시작 전 방문은 소급하지 않습니다.</p>
  </section>;
}
