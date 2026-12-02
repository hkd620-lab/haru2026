import React from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import { AppInstallBanner } from '../../src/app/components/AppInstallBanner';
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
  <MemoryRouter initialEntries={[entry]}><MergeViewerPage /></MemoryRouter>
</>);
