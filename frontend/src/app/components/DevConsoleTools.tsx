import { BarChart3, BookOpen, BookPlus, ClipboardCheck, CreditCard, FlaskConical, Library, NotebookPen, Newspaper, Scale, Wallet, type LucideIcon } from 'lucide-react';

export interface DevTool {
  icon: LucideIcon;
  label: string;
  description: string;
  path: string;
  state?: { format?: string; category?: string; filterFormat?: string };
  external?: boolean;
  aiLibraryOnly?: boolean;
}

export const DEV_TOOL_GROUPS: { id: string; title: string; tools: DevTool[] }[] = [
  { id: 'statistics', title: '서비스 통계', tools: [
    { icon: BarChart3, label: '하루모아뷰 통계', description: '방문 브라우저와 조회 수', path: 'https://haru-moaview.fleecyfeast.chatgpt.site/admin/analytics', external: true },
  ] },
  { id: 'content', title: '지식·콘텐츠', tools: [
    { icon: Library, label: '하루AI지식창고', description: 'AI 대화 저장·검색', path: 'ai-library', aiLibraryOnly: true },
    { icon: NotebookPen, label: '기록에서 책 만들기', description: '기록 소재를 책 초안으로', path: '/admin/record-book' },
    { icon: BookPlus, label: '새 책 만들기', description: '직접 입력한 글로 책 초안 만들기', path: '/book-create' },
    { icon: BookOpen, label: '65노인 책 편집·출간', description: '책 원고 편집과 출간 관리', path: '/admin/elder-book' },
    { icon: Newspaper, label: 'K뉴스 발행', description: '카드뉴스 편집·발행', path: '/admin/k-news-publisher' },
  ] },
  { id: 'operations', title: '운영·검수', tools: [
    { icon: ClipboardCheck, label: '관리자 체크리스트', description: '운영 점검 항목 확인', path: '/admin/checklist' },
    { icon: Scale, label: '하루LAW 익명 공유 검수', description: '검수 대기 자료 확인', path: '/admin/haru-law-review' },
    { icon: NotebookPen, label: '이웃블로그 관리도구', description: '방문·댓글·이웃신청 상태 수동 관리', path: '/tools/blog-neighbor-assistant/', external: true },
  ] },
  { id: 'finance', title: '결제·장부', tools: [
    { icon: CreditCard, label: '구독 환불 요청', description: '환불 요청 검토·승인·거절', path: '/admin/subscription-refunds' },
    { icon: Wallet, label: '보조장부 작성', description: '사업 수입·지출 기록', path: '/record', state: { format: 'HARU보조장부' } },
    { icon: BookOpen, label: '보조장부 목록', description: '작성한 보조장부 보기', path: '/sayu', state: { filterFormat: 'HARU보조장부' } },
  ] },
  { id: 'development', title: '개발·실험', tools: [
    { icon: FlaskConical, label: '나도작가', description: '홈에서 숨긴 글쓰기 도구', path: '/novel-studio' },
  ] },
];

export function DevConsoleTools({ canUseAiLibrary, haruLawPendingCount, onOpen }: {
  canUseAiLibrary: boolean;
  haruLawPendingCount: number | null;
  onOpen: (tool: DevTool) => void;
}) {
  return (
    <div className="space-y-6">
      <nav aria-label="개발 도구 분류" className="flex flex-wrap gap-2">
        {DEV_TOOL_GROUPS.map(group => <a key={group.id} href={`#dev-${group.id}`} className="rounded-lg border border-[#DCE2D7] bg-white px-3 py-2 text-sm font-medium text-[#40533B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4A5A2C]">{group.title}</a>)}
      </nav>
      {DEV_TOOL_GROUPS.map(group => (
        <section key={group.id} id={`dev-${group.id}`} aria-labelledby={`dev-${group.id}-title`} className="scroll-mt-6">
          <h2 id={`dev-${group.id}-title`} className="mb-3 text-lg font-semibold text-[#293A2D]">{group.title}</h2>
          <div className="overflow-hidden rounded-xl border border-[#DCE2D7] bg-white divide-y divide-[#E8ECE3]">
            {group.tools.filter(tool => !tool.aiLibraryOnly || canUseAiLibrary).map(tool => {
              const Icon = tool.icon;
              return <button key={`${tool.path}-${tool.label}`} type="button" onClick={() => onOpen(tool)} className="flex w-full items-start gap-3 px-4 py-4 text-left hover:bg-[#F4F7F0] focus-visible:relative focus-visible:z-10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#4A5A2C]" style={{ wordBreak: 'keep-all', overflowWrap: 'anywhere' }}>
                <Icon size={20} strokeWidth={1.6} className="mt-0.5 shrink-0 text-[#5C7050]" aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <span className="block text-base font-semibold leading-6 text-[#293A2D]">{tool.label}</span>
                  <span className="mt-1 block text-sm leading-6 text-[#63705D]">{tool.description}</span>
                  {tool.path === '/admin/haru-law-review' && haruLawPendingCount !== null && <span className="mt-2 inline-block rounded-md bg-[#EDF4E6] px-2 py-1 text-sm font-medium text-[#405833]">검수 대기 {haruLawPendingCount}건</span>}
                </span>
                {tool.external && <span className="mt-1 shrink-0 text-xs text-[#6C7866]">새 창</span>}
              </button>;
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
