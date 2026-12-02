import React from 'react';
import { createRoot } from 'react-dom/client';
import { AppInstallBanner } from '../../src/app/components/AppInstallBanner';
function promptInstall(outcome: 'accepted' | 'dismissed') {
  const event = new Event('beforeinstallprompt', { cancelable: true });
  Object.assign(event, {
    prompt: async () => { if (outcome === 'accepted') window.dispatchEvent(new Event('appinstalled')); },
    userChoice: Promise.resolve({ outcome }),
  });
  window.dispatchEvent(event);
}
createRoot(document.getElementById('root')!).render(<>
  <AppInstallBanner />
  <button onClick={() => promptInstall('dismissed')}>취소 시나리오 준비</button>
  <button onClick={() => promptInstall('accepted')}>완료 시나리오 준비</button>
</>);
