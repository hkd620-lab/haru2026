import { VisitStatistics } from '../components/VisitStatistics';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { useAuth } from '../contexts/AuthContext';
import { PageHeaderActions } from '../components/PageHeaderActions';
import { AiLibraryPage } from './AiLibraryPage';
import {
  firestoreService,
  type LibraryBackfillPreview,
  type LibraryBackfillRunResult,
} from '../services/firestoreService';
import { hasAiLibraryAccess } from '../utils/aiLibraryAccess';
import { DevConsoleTools, type DevTool } from '../components/DevConsoleTools';

const DEVELOPER_UID = 'naver_lGu8c7z0B13JzA5ZCn_sTu4fD7VcN3dydtnt0t5PZ-8';

export function DevConsolePage() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [activePanel, setActivePanel] = useState<'tools' | 'ai-library'>('tools');
  const [backfillPreview, setBackfillPreview] = useState<LibraryBackfillPreview | null>(null);
  const [backfillResult, setBackfillResult] = useState<LibraryBackfillRunResult | null>(null);
  const [backfillLoading, setBackfillLoading] = useState<'preview' | 'run' | null>(null);
  const [backfillError, setBackfillError] = useState<string | null>(null);
  const [haruLawPendingCount, setHaruLawPendingCount] = useState<number | null>(null);
  const isDeveloper = user?.uid === DEVELOPER_UID;
  const canUseAiLibrary = hasAiLibraryAccess(user?.email, user?.emailVerified);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate('/', { replace: true });
      return;
    }
    if (!isDeveloper && !canUseAiLibrary) navigate('/');
  }, [authLoading, user, isDeveloper, canUseAiLibrary, navigate]);

  useEffect(() => {
    if (!isDeveloper) return;
    let cancelled = false;
    (async () => {
      try {
        const functions = getFunctions(undefined, 'asia-northeast3');
        const callable = httpsCallable<Record<string, never>, { items: unknown[] }>(
          functions,
          'listPendingHaruLawSharedCards',
        );
        const res = await callable({});
        if (!cancelled) {
          setHaruLawPendingCount(Array.isArray(res.data?.items) ? res.data.items.length : 0);
        }
      } catch (error) {
        console.warn('하루LAW 검수 대기 건수 불러오기 실패:', error);
        if (!cancelled) setHaruLawPendingCount(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isDeveloper]);

  const handlePreviewBackfill = async () => {
    if (!user?.uid) return;

    setBackfillLoading('preview');
    setBackfillError(null);
    setBackfillResult(null);
    try {
      const preview = await firestoreService.previewLibraryBackfill(user.uid);
      setBackfillPreview(preview);
    } catch (error) {
      console.error('library 백필 미리보기 실패:', error);
      setBackfillError('미리보기에 실패했습니다. 콘솔 로그를 확인하세요.');
    } finally {
      setBackfillLoading(null);
    }
  };

  const handleRunBackfill = async () => {
    if (!user?.uid) return;
    const ok = window.confirm('과거 타임라인·식물탐정을 라이브러리에 인덱싱합니다. 실행할까요?');
    if (!ok) return;

    setBackfillLoading('run');
    setBackfillError(null);
    try {
      const result = await firestoreService.runLibraryBackfill(user.uid);
      setBackfillResult(result);
    } catch (error) {
      console.error('library 백필 실행 실패:', error);
      setBackfillError('백필 실행에 실패했습니다. 콘솔 로그를 확인하세요.');
    } finally {
      setBackfillLoading(null);
    }
  };

  if (!user || (!isDeveloper && !canUseAiLibrary)) return null;

  if (canUseAiLibrary && !isDeveloper) {
    return <AiLibraryPage />;
  }

  if (activePanel === 'ai-library') {
    return (
      <div className="min-h-screen pb-20" style={{ backgroundColor: '#F4F6F1', color: '#293A2D' }}>
        <PageHeaderActions onClose={() => setActivePanel('tools')} />
        <AiLibraryPage />
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-20" style={{ backgroundColor: '#F4F6F1', color: '#293A2D' }}>
      <PageHeaderActions onClose={() => navigate('/v2')} />

      <div className="max-w-2xl mx-auto px-4 pt-4">
        <h1 className="text-2xl font-bold" style={{ color: '#1A3C6E' }}>
          개발자 콘솔
        </h1>
        <p className="text-sm text-gray-600 mt-1">
          기능별 운영 도구 · 개발자 전용
        </p>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-6">
        <DevConsoleTools
          canUseAiLibrary={canUseAiLibrary}
          haruLawPendingCount={haruLawPendingCount}
          onOpen={(tool: DevTool) => {
            if (tool.path === 'ai-library') { setActivePanel('ai-library'); return; }
            if (tool.external) { window.open(tool.path, '_blank', 'noopener,noreferrer'); return; }
            navigate(tool.path, tool.state ? { state: tool.state } : undefined);
          }}
        />
        <VisitStatistics />
        <details className="mt-8 rounded-xl border border-[#DCE2D7] bg-white">
          <summary className="cursor-pointer px-4 py-4 text-base font-semibold text-[#40533B]">데이터 유지보수</summary>
        <section className="border-t border-[#E8ECE3] p-4">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div>
              <h2 className="font-bold text-lg" style={{ color: '#1A3C6E' }}>
                라이브러리 연결
              </h2>
              <p className="text-sm text-gray-600 mt-1">
                기존 타임라인·식물 기록을 연결합니다.
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handlePreviewBackfill}
                disabled={backfillLoading !== null}
                className="px-4 py-2 rounded-xl border border-gray-300 text-sm font-semibold disabled:opacity-50"
              >
                {backfillLoading === 'preview' ? '확인 중' : '미리보기'}
              </button>
              <button
                type="button"
                onClick={handleRunBackfill}
                disabled={backfillLoading !== null}
                className="px-4 py-2 rounded-xl text-white text-sm font-semibold disabled:opacity-50"
                style={{ backgroundColor: '#1A3C6E' }}
              >
                {backfillLoading === 'run' ? '실행 중' : '실행'}
              </button>
            </div>
          </div>

          {backfillError && (
            <p className="mt-4 text-sm font-medium text-red-600">
              {backfillError}
            </p>
          )}

          {backfillPreview && (
            <div className="mt-4 rounded-xl bg-gray-50 border border-gray-100 p-4 text-sm text-gray-700">
              <p className="font-semibold" style={{ color: '#1A3C6E' }}>
                미리보기 결과
              </p>
              <p className="mt-1">
                타임라인 {backfillPreview.timelines.length}개 / 식물탐정 {backfillPreview.plants.length}개 / 합계 {backfillPreview.total}건
              </p>
            </div>
          )}

          {backfillResult && (
            <div className="mt-4 rounded-xl bg-gray-50 border border-gray-100 p-4 text-sm text-gray-700">
              <p className="font-semibold" style={{ color: '#1A3C6E' }}>
                실행 결과
              </p>
              <p className="mt-1">
                타임라인 {backfillResult.timelinesWritten}건 / 식물탐정 {backfillResult.plantsWritten}건 / 실패 {backfillResult.failed.length}건
              </p>
              {backfillResult.failed.length > 0 && (
                <ul className="mt-2 list-disc pl-5 text-red-600">
                  {backfillResult.failed.slice(0, 5).map((refPath) => (
                    <li key={refPath}>{refPath}</li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </section>

        </details>
      </div>
    </div>
  );
}
