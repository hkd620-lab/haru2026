import { getFormatDisplayName } from '../records/recordFormatDescriptions';
import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { ChevronLeft, ChevronRight, X, Printer, Download, FileText } from 'lucide-react';
import { RecordFormat } from '../services/firestoreService';
import { getOrigin } from '../services/v2Origin';
import { toast } from 'sonner';
import { exportRecordsToEpub } from '../services/epubExportService';
import GrapeLoadingMini from '../components/GrapeLoadingMini';
import { EpubReaderNotice } from '../components/EpubReaderNotice';
import { getEpubReaderHint } from '../utils/epubReaderGuide';
import { buildFormatKeyMap } from '../records/formatRegistry';
import { getRecordPhotoUrls, isSpecialDayRecord } from '../records/recordStats';

// 합본 보기에서 사진을 찾을 형식(그 밖의 형식은 일기 접두어로 찾는다)
const MAX_EPUB_RECORDS = 500;

const MERGE_VIEWER_FORMATS: RecordFormat[] = [
  '일기', '에세이', '선교보고', '일반보고', '업무일지', '여행기록', '텃밭일지', '애완동물관찰일지', '육아일기', '메모', '독서사유',
];


interface ViewerRecord {
  date: string;
  weather?: string;
  temperature?: string;
  mood?: string;
  [key: string]: any;
}

interface LocationState {
  records: ViewerRecord[];
  format: RecordFormat;
  startDate: string;
  endDate: string;
  filter?: 'all' | 'special';
}

export function MergeViewerPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const state = location.state as LocationState | null;

  const [currentPage, setCurrentPage] = useState(0);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [coverImage, setCoverImage] = useState<string | null>(null);
  const [epubLoading, setEpubLoading] = useState(false);

  if (!state || !state.records || state.records.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <p className="text-lg mb-4" style={{ color: '#666' }}>
            표시할 기록이 없습니다
          </p>
          <button
            onClick={() => navigate('/merge')}
            className="px-6 py-2 rounded-lg"
            style={{ backgroundColor: '#1A3C6E', color: '#FEFBE8' }}
          >
            돌아가기
          </button>
        </div>
      </div>
    );
  }

  const { records, format, startDate, endDate } = state;
  const totalPages = records.length + 2;

  // 형식별 prefix (값은 형식 등록부, 범위는 MERGE_VIEWER_FORMATS)
  const formatPrefix = buildFormatKeyMap(MERGE_VIEWER_FORMATS)[format as RecordFormat] || 'diary';
  const filterLabel = state.filter === 'special' ? '특별한 날로 표시한 SAYU 기록' : 'SAYU 완료 기록';
  const specialDayCount = records.filter((record) => isSpecialDayRecord(record, formatPrefix)).length;

  // 사진: 그 형식의 _images(없으면 _imageMeta), 기록당 최대 5장 — EPUB(functions/src/epubExport.ts)과 같은 규칙
  const getImages = (record: ViewerRecord): string[] => getRecordPhotoUrls(record, formatPrefix);

  // 대표 사진 후보 목록 (records 순서대로 각 레코드 첫 번째 이미지)
  const getCoverCandidates = (): string[] => {
    const candidates: string[] = [];
    for (const record of records) {
      const images = getImages(record);
      if (images.length > 0) {
        candidates.push(images[0]);
      }
    }
    return candidates;
  };

  const handlePrevPage = () => {
    if (currentPage > 0) {
      setCurrentPage(currentPage - 1);
    }
  };

  const handleNextPage = () => {
    if (currentPage < totalPages - 1) {
      setCurrentPage(currentPage + 1);
    }
  };

  const handleClose = () => {
    // v2 origin이 있으면 곧장 v2로 닫기, 없으면 합본 첫 화면으로
    navigate(getOrigin() || '/merge');
  };

  // 대표 사진: 로드 가능한 첫 번째 이미지를 비동기로 탐색
  useEffect(() => {
    const candidates = getCoverCandidates();
    if (candidates.length === 0) {
      setCoverImage(null);
      return;
    }

    let cancelled = false;
    const tryNext = (index: number) => {
      if (cancelled || index >= candidates.length) {
        if (!cancelled) setCoverImage(null);
        return;
      }
      const img = new Image();
      img.onload = () => { if (!cancelled) setCoverImage(candidates[index]); };
      img.onerror = () => { tryNext(index + 1); };
      img.src = candidates[index];
    };
    tryNext(0);

    return () => { cancelled = true; };
  }, [records]);

  // ========================================
  // 💾 PDF 저장 (window.print 방식 — SayuModal과 동일)
  // ========================================
  const handleSavePDF = () => {
    const originalTitle = document.title;
    document.title = `HARU_${format}_${startDate}.pdf`;
    window.print();
    setTimeout(() => {
      document.title = originalTitle;
    }, 1000);
  };

  // ========================================
  // 📚 EPUB 저장
  // ========================================
  const handleSaveEPUB = async () => {
    setEpubLoading(true);
    try {
      // 화면·PDF와 같은 기록(같은 순서)을 EPUB에 담도록 기록 ID를 넘긴다. 서버는 한 번에 500개까지 받는다.
      if (records.length > MAX_EPUB_RECORDS) {
        toast.warning(`EPUB은 한 번에 ${MAX_EPUB_RECORDS}개 기록까지 만들 수 있습니다. 기간을 나눠 주세요.`);
        return;
      }
      const result = await exportRecordsToEpub(startDate, endDate, format as string, records.map((record) => String(record.id)), state.filter);
      if (!result) return;
      const { count, fileName, skippedPhotos, limitedPhotos } = result;
      toast.success(`EPUB 저장 완료 — ${count}개 기록 · ${fileName}`, { description: getEpubReaderHint(), duration: 8000 });
      if (skippedPhotos > 0) toast.warning(`사진 ${skippedPhotos}장을 내려받지 못해 EPUB에서 뺐습니다.`);
      if (limitedPhotos > 0) toast.warning(`EPUB 한 파일에는 사진을 200장까지 넣습니다. 사진 ${limitedPhotos}장은 넣지 않았습니다.`);
    } catch (err) {
      console.error('EPUB 저장 실패:', err);
      toast.error('EPUB 저장에 실패했습니다. 다시 시도해 주세요.');
    } finally {
      setEpubLoading(false);
    }
  };

  // 사진 레이아웃 렌더링 (인쇄용)
  const renderPhotosForPrint = (images: string[]) => {
    if (images.length === 0) return null;

    // 4장 이상도 모두 표시한다. 기존 1~3장 배치는 유지한다.
    if (images.length >= 4) {
      return (
        <div className="print-photos mb-4" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
          {images.map((img, idx) => (
            <img key={idx} src={img} alt={`기록 사진 ${idx + 1}`}
              className="w-full rounded-lg object-contain"
              style={{ width: '100%', minWidth: 0, height: 120, maxHeight: 120, backgroundColor: '#f5f5f5' }}
              onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
          ))}
        </div>
      );
    }

    // 1장
    if (images.length === 1) {
      return (
        <div className="print-photos mb-4">
          <img
            src={images[0]}
            alt="기록 사진"
            className="w-full rounded-lg object-contain"
            style={{ maxHeight: '200px', backgroundColor: '#f5f5f5' }}
            onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
          />
        </div>
      );
    }

    // 2장
    if (images.length === 2) {
      return (
        <div className="print-photos mb-4 grid grid-cols-2 gap-2">
          {images.map((img, idx) => (
            <img
              key={idx}
              src={img}
              alt={`기록 사진 ${idx + 1}`}
              className="w-full rounded-lg object-contain"
              style={{ height: '120px', backgroundColor: '#f5f5f5' }}
              onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
            />
          ))}
        </div>
      );
    }

    // 3장
    return (
      <div className="print-photos mb-4">
        <div className="mb-2">
          <img
            src={images[0]}
            alt="기록 사진 1"
            className="w-full rounded-lg object-contain"
            style={{ maxHeight: '150px', backgroundColor: '#f5f5f5' }}
            onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
          />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <img
            src={images[1]}
            alt="기록 사진 2"
            className="w-full rounded-lg object-contain"
            style={{ height: '80px', backgroundColor: '#f5f5f5' }}
            onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
          />
          <img
            src={images[2]}
            alt="기록 사진 3"
            className="w-full rounded-lg object-contain"
            style={{ height: '80px', backgroundColor: '#f5f5f5' }}
            onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
          />
        </div>
      </div>
    );
  };

  // 화면 표시용 사진 레이아웃
  const renderPhotosForScreen = (images: string[]) => {
    if (images.length === 0) return null;

    // 4장 이상도 모두 표시한다. 기존 1~3장 배치는 유지한다.
    if (images.length >= 4) {
      return (
        <div className="mb-6" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
          {images.map((img, idx) => (
            <img key={idx} src={img} alt={`기록 사진 ${idx + 1}`}
              className="w-full rounded-lg object-contain"
              style={{ width: '100%', minWidth: 0, height: 200, backgroundColor: '#f5f5f5' }}
              onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
          ))}
        </div>
      );
    }

    // 1장
    if (images.length === 1) {
      return (
        <div className="mb-6">
          <img
            src={images[0]}
            alt="기록 사진"
            className="w-full rounded-lg shadow-md object-contain"
            style={{ maxHeight: '400px', backgroundColor: '#f5f5f5' }}
            onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
          />
        </div>
      );
    }

    // 2장
    if (images.length === 2) {
      return (
        <div className="mb-6 grid grid-cols-2 gap-3">
          {images.map((img, idx) => (
            <img
              key={idx}
              src={img}
              alt={`기록 사진 ${idx + 1}`}
              className="w-full rounded-lg shadow-md object-contain"
              style={{ height: '200px', backgroundColor: '#f5f5f5' }}
              onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
            />
          ))}
        </div>
      );
    }

    // 3장
    return (
      <div className="mb-6">
        <div className="mb-3">
          <img
            src={images[0]}
            alt="기록 사진 1"
            className="w-full rounded-lg shadow-md object-contain"
            style={{ maxHeight: '300px', backgroundColor: '#f5f5f5' }}
            onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <img
            src={images[1]}
            alt="기록 사진 2"
            className="w-full rounded-lg shadow-sm object-contain"
            style={{ height: '150px', backgroundColor: '#f5f5f5' }}
            onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
          />
          <img
            src={images[2]}
            alt="기록 사진 3"
            className="w-full rounded-lg shadow-sm object-contain"
            style={{ height: '150px', backgroundColor: '#f5f5f5' }}
            onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
          />
        </div>
      </div>
    );
  };

  const getPreviewContent = () => {
    if (currentPage === 0) {
      return {
        title: `${getFormatDisplayName(format)} 합본`,
        preview: `${startDate} ~ ${endDate}\n총 ${records.length}개의 기록 · ${filterLabel}`,
      };
    }
    if (currentPage === totalPages - 1) {
      return {
        title: '기록 요약',
        preview: `총 ${records.length}개 · 특별한 날 ${specialDayCount}건`,
      };
    }
    const record = records[currentPage - 1];
    const sayuContent = record[`${formatPrefix}_sayu`] || '내용 없음';
    const dateLabel = new Date(record.date + 'T00:00:00').toLocaleDateString('ko-KR', {
      year: 'numeric', month: 'long', day: 'numeric', weekday: 'long',
    });
    return {
      title: dateLabel,
      preview: sayuContent.length > 120 ? sayuContent.slice(0, 120) + '…' : sayuContent,
    };
  };

  const renderPage = () => {
    // 표지 페이지
    if (currentPage === 0) {
      return (
        <div className="h-full flex flex-col items-center justify-center p-8 bg-gradient-to-br from-blue-50 to-purple-50">
          <h1 className="text-3xl font-bold mb-4" style={{ color: '#1A3C6E' }}>
            {getFormatDisplayName(format)} 합본
          </h1>
          <p className="text-lg mb-2" style={{ color: '#666' }}>
            {startDate} ~ {endDate}
          </p>
          <div className="mt-8 text-center">
            <p className="text-sm" style={{ color: '#999' }}>
              총 {records.length}개의 기록
            </p>
            <p className="text-sm" style={{ color: '#999' }}>
              {filterLabel}
            </p>
          </div>
          
          {/* 대표 사진 */}
          <div className="mt-12">
            {coverImage ? (
              <img
                src={coverImage}
                alt="대표 사진"
                className="rounded-lg shadow-2xl"
                style={{ maxWidth: '400px', maxHeight: '400px', objectFit: 'cover' }}
                onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
              />
            ) : (
              <div
                className="rounded-lg flex items-center justify-center"
                style={{
                  width: '400px',
                  height: '400px',
                  backgroundColor: '#f5f5f5',
                  border: '2px dashed #d1d5db',
                }}
              >
                <p style={{ color: '#999', fontSize: '14px' }}>사진 없음</p>
              </div>
            )}
          </div>
        </div>
      );
    }

    // 요약 페이지 (마지막)
    if (currentPage === totalPages - 1) {
      return (
        <div className="h-full flex flex-col items-center justify-center p-8 bg-gradient-to-br from-purple-50 to-blue-50">
          <h2 className="text-2xl font-bold mb-8" style={{ color: '#1A3C6E' }}>
            기록 요약
          </h2>
          <div className="grid grid-cols-2 gap-6 max-w-md w-full">
            <div className="bg-white rounded-lg p-6 shadow-md text-center">
              <p className="text-sm mb-2" style={{ color: '#999' }}>
                총 기록 수
              </p>
              <p className="text-4xl font-bold" style={{ color: '#1A3C6E' }}>
                {records.length}
              </p>
            </div>
            <div className="bg-white rounded-lg p-6 shadow-md text-center">
              <p className="text-sm mb-2" style={{ color: '#999' }}>
                특별한 날
              </p>
              <p className="text-4xl font-bold" style={{ color: '#1A3C6E' }}>
                {specialDayCount}
              </p>
            </div>
          </div>
        </div>
      );
    }

    // Day 페이지
    const recordIndex = currentPage - 1;
    const record = records[recordIndex];
    const sayuKey = `${formatPrefix}_sayu`;
    const sayuContent = record[sayuKey] || '내용 없음';
    const images = getImages(record);

    return (
      <div className="h-full overflow-y-auto p-8 bg-white">
        <div className="max-w-3xl mx-auto">
          {/* 날짜 */}
          <h2 className="text-2xl font-bold mb-2" style={{ color: '#1A3C6E' }}>
            {new Date(record.date + 'T00:00:00').toLocaleDateString('ko-KR', {
              year: 'numeric',
              month: 'long',
              day: 'numeric',
              weekday: 'long',
            })}
          </h2>
          {/* 환경 정보 */}
          <div className="flex gap-2 flex-wrap mb-6">
            {isSpecialDayRecord(record, formatPrefix) && (
              <span
                className="px-4 py-2 rounded-full text-sm font-medium"
                style={{ backgroundColor: '#FFF8F0', color: '#F59E0B' }}
              >
                ✨ 특별한 날
              </span>
            )}
            {record.weather && (
              <span
                className="px-4 py-2 rounded-full text-sm font-medium"
                style={{ backgroundColor: '#FDF6C3', color: '#1A3C6E' }}
              >
                {record.weather}
              </span>
            )}
            {record.temperature && (
              <span
                className="px-4 py-2 rounded-full text-sm font-medium"
                style={{ backgroundColor: '#FDF6C3', color: '#1A3C6E' }}
              >
                {record.temperature}
              </span>
            )}
            {record.mood && (
              <span
                className="px-4 py-2 rounded-full text-sm font-medium"
                style={{ backgroundColor: '#FDF6C3', color: '#1A3C6E' }}
              >
                {record.mood}
              </span>
            )}
          </div>
          {/* 제목 병기 */}
          {(record[`${formatPrefix}_title`] || record[`${formatPrefix}_ai_title`]) && (
            <div className="mt-3 mb-4" style={{ fontSize: '15px', fontWeight: 600, color: '#333' }}>
              {record[`${formatPrefix}_title`] || record[`${formatPrefix}_ai_title`]}
              {record[`${formatPrefix}_ai_title`] && record[`${formatPrefix}_title`] &&
                record[`${formatPrefix}_ai_title`] !== record[`${formatPrefix}_title`] && (
                <span style={{ fontSize: '12px', color: '#999', fontWeight: 400, marginLeft: '6px' }}>
                  ({record[`${formatPrefix}_ai_title`]})
                </span>
              )}
            </div>
          )}
          {/* 사진 */}
          {renderPhotosForScreen(images)}

          {/* SAYU 본문 */}
          <div
            className="bg-gray-50 rounded-lg p-6"
            style={{ border: '1px solid #e5e5e5' }}
          >
            <p
              className="whitespace-pre-wrap"
              style={{ fontSize: '15px', lineHeight: '1.8', color: '#333' }}
            >
              {sayuContent}
            </p>
          </div>
        </div>
      </div>
    );
  };

  return (
    <>
      <style>{`
        /* 인쇄 스타일 */
        @media print {
          /* 화면 전용 요소 숨김 */
          .print-hide {
            display: none !important;
          }

          /* 인쇄 전용만 표시 */
          .print-show {
            display: block !important;
          }

          /* ─── 1단계: 모든 배경 투명 제거 (커밋 7adc622a 방식) ─── */
          * {
            background: transparent !important;
            background-color: transparent !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
            box-shadow: none !important;
            text-shadow: none !important;
          }

          /* ─── 2단계: 흰색 필요한 영역만 복원 ─── */
          html, body, #root, .print-page, .print-content {
            background: white !important;
            background-color: white !important;
          }

          /* 환경 태그(날씨/기분/특별한 날 뱃지) 인쇄 시 흰색 처리 */
          .env-tag {
            background: white !important;
            background-color: white !important;
            border: 0.5px solid #ccc !important;
          }

          /* App Layout 래퍼 배경/높이 초기화 */
          .min-h-screen,
          [class*="min-h-screen"],
          .App, main {
            background: white !important;
            background-color: white !important;
            min-height: auto !important;
          }

          /* 페이지 규격 고정 */
          .print-page {
            width: 210mm !important;
            min-height: 297mm !important;
            margin: 0 auto !important;
            page-break-after: always !important;
            box-sizing: border-box !important;
          }

          @page {
            size: A4;
            margin: 20mm;
          }

          /* 페이지 레이아웃 */
          .print-page {
            width: 210mm !important;
            min-height: 297mm !important;
            margin: 0 auto !important;
            page-break-after: always !important;
            box-sizing: border-box !important;
          }

          /* 표지 페이지 */
          .print-cover {
            display: block;
            text-align: center;
            padding-top: 100mm;
          }

          .print-cover h1 {
            font-size: 28pt;
            font-weight: bold;
            color: #1A3C6E;
            margin-bottom: 20px;
          }

          .print-cover img {
            max-width: 120mm;
            max-height: 120mm;
            object-fit: cover;
            border-radius: 8px;
            margin: 30px auto 0;
            display: block;
          }

          /* Day 페이지 */
          .print-day {
            display: block;
            padding: 10mm 0;
          }

          .print-day-header {
            margin-bottom: 20px;
          }

          .print-day-header h2 {
            font-size: 16pt;
            font-weight: 600;
            color: #1A3C6E;
            margin: 0 0 12px 0;
          }

          .env-tag {
            background: #f3f4f6 !important;
            border: 1px solid #e5e5e5 !important;
            display: inline-block;
            margin-bottom: 4px;
          }

          .print-photos {
            margin-bottom: 20px;
          }

          .print-photos img {
            border-radius: 8px;
            max-width: 100% !important;
            height: auto !important;
            display: block;
            page-break-inside: avoid;
            break-inside: avoid;
          }

          .print-content {
            padding: 20px;
            border-radius: 8px;
            border: 1px solid #e5e5e5;
            background: white !important;
            display: block;
          }

          .print-content p {
            font-size: 11pt;
            line-height: 1.7;
            color: #333;
            white-space: pre-wrap;
            word-break: break-word;
          }

          /* 요약 페이지 */
          .print-summary {
            display: block;
            text-align: center;
            padding-top: 80mm;
          }

          .print-summary h2 {
            font-size: 24pt;
            color: #1A3C6E;
            margin-bottom: 40px;
          }

          /* 그림자 제거 */
          * {
            box-shadow: none !important;
            text-shadow: none !important;
            animation: none !important;
            transition: none !important;
          }

          /* 빈 컨테이너 숨기기 */
          div:empty,
          span:empty {
            display: none !important;
          }
        }

        /* 화면 전용 - 인쇄 시 숨김 */
        @media screen {
          .print-show {
            position: fixed !important;
            left: -9999px !important;
            top: 0 !important;
            visibility: hidden !important;
            opacity: 0 !important;
            pointer-events: none !important;
          }
        }
      `}</style>

      {/* 화면 표시용 뷰어 */}
      <div className="print-hide fixed bg-gray-900 flex flex-col"
        style={{
          top: 'calc(56px + var(--haru-install-banner-height, 0px))',
          left: 0,
          right: 0,
          bottom: '64px',
          zIndex: 40
        }}
      >
        {/* 상단 헤더 */}
        <div className="flex items-center justify-between px-4 py-3 bg-white border-b" style={{ borderColor: '#e5e5e5' }}>
          <div className="flex items-center gap-1">
            <button
              onClick={() => {
                if (window.history.length > 1) navigate(-1);
                else handleClose();
              }}
              className="p-2 rounded hover:bg-gray-100 transition-colors"
              aria-label="뒤로가기"
              title="뒤로가기"
            >
              <ChevronLeft className="w-5 h-5" style={{ color: '#666' }} />
            </button>
            <button
              onClick={handleClose}
              className="p-2 rounded hover:bg-gray-100 transition-colors"
              aria-label="닫기"
              title="닫기"
            >
              <X className="w-5 h-5" style={{ color: '#666' }} />
            </button>
          </div>
          <div className="text-sm font-medium" style={{ color: '#1A3C6E' }}>
            {getFormatDisplayName(format)} 합본
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setShowPreviewModal(true)}
              className="p-2 rounded hover:bg-gray-100 transition-colors"
              title="저장"
            >
              <Download className="w-5 h-5" style={{ color: '#10b981' }} />
            </button>
            <div style={{ width: 1, height: 20, backgroundColor: '#e5e5e5', margin: '0 2px' }} />
            <button
              onClick={() => setShowPreviewModal(true)}
              className="p-2 rounded hover:bg-gray-100 transition-colors"
              title="인쇄"
            >
              <Printer className="w-5 h-5" style={{ color: '#10b981' }} />
            </button>
          </div>
        </div>

        {/* 뷰어 영역 */}
        <div className="flex-1 bg-white relative overflow-hidden">
          <div className="h-full">
            {renderPage()}
          </div>
        </div>

        {/* 하단 네비게이션 */}
        <div className="bg-white border-t px-4 py-4" style={{ borderColor: '#e5e5e5' }}>
          <div className="flex items-center justify-between max-w-md mx-auto">
            <button
              onClick={handlePrevPage}
              disabled={currentPage === 0}
              className="p-3 rounded-lg transition-all disabled:opacity-30"
              style={{
                backgroundColor: currentPage === 0 ? '#f5f5f5' : '#1A3C6E',
                color: currentPage === 0 ? '#999' : '#FAF9F6',
              }}
            >
              <ChevronLeft className="w-6 h-6" />
            </button>

            <div className="text-sm font-medium" style={{ color: '#666' }}>
              {currentPage + 1} / {totalPages}
            </div>

            <button
              onClick={handleNextPage}
              disabled={currentPage === totalPages - 1}
              className="p-3 rounded-lg transition-all disabled:opacity-30"
              style={{
                backgroundColor: currentPage === totalPages - 1 ? '#f5f5f5' : '#1A3C6E',
                color: currentPage === totalPages - 1 ? '#999' : '#FAF9F6',
              }}
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          </div>

          {/* 페이지 인디케이터 */}
          <div className="flex justify-center gap-1 mt-3">
            {Array.from({ length: totalPages }).map((_, idx) => (
              <div
                key={idx}
                className="h-1.5 rounded-full transition-all"
                style={{
                  width: idx === currentPage ? '24px' : '8px',
                  backgroundColor: idx === currentPage ? '#1A3C6E' : '#d1d5db',
                }}
              />
            ))}
          </div>
        </div>
      </div>

      {/* 미리보기 모달 */}
      {showPreviewModal && (() => {
        const { title, preview } = getPreviewContent();
        return (
          <>
            {/* 반투명 오버레이 */}
            <div
              className="fixed inset-0 bg-black/50 z-50"
              onClick={() => setShowPreviewModal(false)}
            />
            {/* 바텀 시트 */}
            <div
              className="fixed left-0 right-0 bottom-0 z-50 bg-white"
              style={{ borderRadius: '20px 20px 0 0', padding: '16px 20px 32px' }}
            >
              {/* 핸들 바 */}
              <div style={{ width: 40, height: 4, backgroundColor: '#d1d5db', borderRadius: 2, margin: '0 auto 20px' }} />
              {/* 제목 */}
              <h3 className="text-base font-semibold mb-4 text-center" style={{ color: '#1A3C6E' }}>
                인쇄 / 저장 미리보기
              </h3>
              {/* 미리보기 박스 */}
              <div
                className="rounded-lg p-4 mb-5 modal-preview-box"
                style={{ border: '1px solid #e5e5e5', backgroundColor: '#FEFBE8' }}
              >
                <p className="text-sm font-semibold mb-2" style={{ color: '#1A3C6E' }}>{title}</p>
                <p className="text-xs whitespace-pre-line" style={{ color: '#555', lineHeight: 1.7 }}>{preview}</p>
              </div>
              {/* PDF 저장 버튼 */}
              <button
                onClick={() => { setShowPreviewModal(false); setTimeout(handleSavePDF, 100); }}
                className="w-full py-3 rounded-lg text-sm font-semibold transition-all hover:opacity-90 flex items-center justify-center gap-2 mb-3"
                style={{ backgroundColor: '#10b981', color: '#FEFBE8' }}
              >
                💾 PDF 저장
              </button>
              {/* EPUB 저장 버튼 */}
              <button
                onClick={() => { setShowPreviewModal(false); handleSaveEPUB(); }}
                disabled={epubLoading}
                className="w-full py-3 rounded-lg text-sm font-semibold transition-all hover:opacity-90 flex items-center justify-center gap-2 mb-3 disabled:opacity-50"
                style={{ backgroundColor: '#1A3C6E', color: '#FEFBE8' }}
              >
                {epubLoading
                  ? <><GrapeLoadingMini size={18} color="#FEFBE8" /> EPUB 생성 중...</>
                  : '📚 EPUB 저장'}
              </button>
              <div className="mb-3"><EpubReaderNotice /></div>
              {/* 취소 버튼 */}
              <button
                onClick={() => setShowPreviewModal(false)}
                className="w-full py-3 rounded-lg text-sm transition-all hover:bg-gray-100"
                style={{ color: '#999', border: '1px solid #e5e5e5' }}
              >
                취소
              </button>
            </div>
          </>
        );
      })()}

      {/* 인쇄 전용 레이아웃 */}
      <div className="print-show">
        {/* 표지 */}
        <div className="print-page print-cover">
          <h1>{getFormatDisplayName(format)} 합본</h1>
          <p style={{ fontSize: '14pt', color: '#666', marginBottom: '10px' }}>
            {startDate} ~ {endDate}
          </p>
          <p style={{ fontSize: '12pt', color: '#999' }}>
            총 {records.length}개의 기록
          </p>
          <p style={{ fontSize: '12pt', color: '#999' }}>
            {filterLabel}
          </p>
          {coverImage && (
            <img src={coverImage} alt="대표 사진" />
          )}
        </div>

        {/* Day 페이지들 */}
        {records.map((record, idx) => {
          const sayuKey = `${formatPrefix}_sayu`;
          const sayuContent = record[sayuKey] || '내용 없음';
          const images = getImages(record);

          return (
            <div key={idx} className="print-page print-day">
              <div className="print-day-header">
                <h2>
                  {new Date(record.date + 'T00:00:00').toLocaleDateString('ko-KR', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                    weekday: 'long',
                  })}
                </h2>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '8px' }}>
                  {isSpecialDayRecord(record, formatPrefix) && (
                    <span className="env-tag" style={{
                      fontSize: '10pt',
                      padding: '4px 12px',
                      borderRadius: '12px',
                      backgroundColor: '#FFF8F0',
                      color: '#F59E0B'
                    }}>
                      ✨ 특별한 날
                    </span>
                  )}
                  {record.weather && (
                    <span className="env-tag" style={{
                      fontSize: '9pt',
                      padding: '3px 8px',
                      borderRadius: '4px',
                      backgroundColor: '#FDF6C3',
                      color: '#1A3C6E'
                    }}>
                      {record.weather}
                    </span>
                  )}
                  {record.temperature && (
                    <span className="env-tag" style={{
                      fontSize: '9pt',
                      padding: '3px 8px',
                      borderRadius: '4px',
                      backgroundColor: '#FDF6C3',
                      color: '#1A3C6E'
                    }}>
                      {record.temperature}
                    </span>
                  )}
                  {record.mood && (
                    <span className="env-tag" style={{
                      fontSize: '9pt',
                      padding: '3px 8px',
                      borderRadius: '4px',
                      backgroundColor: '#FDF6C3',
                      color: '#1A3C6E'
                    }}>
                      {record.mood}
                    </span>
                  )}
                </div>
              </div>

              {renderPhotosForPrint(images)}

              <div className="print-content">
                <p>{sayuContent}</p>
              </div>
            </div>
          );
        })}

        {/* 요약 페이지 */}
        <div className="print-page print-summary">
          <h2>기록 요약</h2>
          <div style={{ width: '100%', maxWidth: '400px' }}>
            <div style={{ 
              background: 'white', 
              padding: '30px', 
              borderRadius: '8px',
              border: '1px solid #e5e5e5',
              marginBottom: '20px'
            }}>
              <p style={{ fontSize: '10pt', color: '#999', marginBottom: '10px' }}>총 기록 수</p>
              <p style={{ fontSize: '28pt', fontWeight: 'bold', color: '#1A3C6E' }}>
                {records.length}개
              </p>
            </div>
            <div style={{ 
              background: 'white', 
              padding: '30px', 
              borderRadius: '8px',
              border: '1px solid #e5e5e5'
            }}>
              <p style={{ fontSize: '10pt', color: '#999', marginBottom: '10px' }}>특별한 날</p>
              <p style={{ fontSize: '28pt', fontWeight: 'bold', color: '#1A3C6E' }}>
                {specialDayCount}건
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}