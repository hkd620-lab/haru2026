import { Link } from 'react-router';

/** Advance notice is visible in the service, not only on the privacy-policy page. */
export function VisitStatsNotice() {
  if (Date.now() >= Date.parse('2026-12-11T00:00:00+09:00')) return null;
  return <aside aria-label="방문 통계 사전 공지" className="border-b border-[#DCE2D7] bg-[#F4F6F1] px-4 py-3 text-center text-sm leading-relaxed text-[#293A2D] print:hidden">
    <Link to="/privacy#visit-statistics" className="underline underline-offset-2">공지 · 12월 11일부터 로그인 계정 기준 방문 통계를 집계합니다. 수집 항목·보유기간 확인</Link>
  </aside>;
}
