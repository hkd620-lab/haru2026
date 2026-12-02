import React from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import { AppInstallBanner } from '../../src/app/components/AppInstallBanner';
import { PageHeaderActions } from '../../src/app/components/PageHeaderActions';
import { MergeViewerPage } from '../../src/app/pages/MergeViewerPage';
import '../../src/styles/index.css';

const entry = {
  pathname: '/merge-viewer',
  state: {
    records: [{ date: '2026-12-03', diary_sayu: '설치 안내 배치 검증용 합성 기록입니다.' }],
    format: '일기', startDate: '2026-12-03', endDate: '2026-12-03',
  },
};
createRoot(document.getElementById('root')!).render(<>
  <AppInstallBanner />
  <MemoryRouter initialEntries={[entry]}><div className="min-h-screen">
    {new URLSearchParams(window.location.search).has('actions')
      ? <><PageHeaderActions /><p>공통 페이지 이동 버튼 배치 검증</p></>
      : <MergeViewerPage />}
  </div></MemoryRouter>
</>);
