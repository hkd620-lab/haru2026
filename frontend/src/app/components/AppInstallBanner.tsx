import { useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { consumeInstallEvent, getAppInstallState, markAppInstalled, subscribeAppInstall } from '../services/appInstallState';
import './AppInstallBanner.css';

export function AppInstallBanner() {
  const { installed, installEvent } = useSyncExternalStore(subscribeAppInstall, getAppInstallState);
  const [showGuide, setShowGuide] = useState(false);
  const [busy, setBusy] = useState(false);
  const bannerRef = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const root = document.documentElement;
    const updateHeight = () => {
      const rect = bannerRef.current?.getBoundingClientRect();
      const visibleHeight = rect ? Math.max(0, Math.min(rect.height, rect.bottom)) : 0;
      root.style.setProperty('--haru-install-banner-height', `${visibleHeight}px`);
    };
    updateHeight();
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(updateHeight) : null;
    if (bannerRef.current) observer?.observe(bannerRef.current);
    window.addEventListener('resize', updateHeight);
    window.addEventListener('scroll', updateHeight, { passive: true });
    let active = true;
    document.fonts?.ready.then(() => { if (active) updateHeight(); });
    return () => {
      active = false;
      observer?.disconnect();
      window.removeEventListener('resize', updateHeight);
      window.removeEventListener('scroll', updateHeight);
      root.style.removeProperty('--haru-install-banner-height');
    };
  }, [installed, showGuide, installEvent, busy]);
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const safari = /Safari/.test(navigator.userAgent) && !/Chrome|Chromium|CriOS|Edg|OPR|Android/.test(navigator.userAgent);

  async function install() {
    if (!installEvent) { setShowGuide(value => !value); return; }
    setBusy(true);
    try {
      await installEvent.prompt();
      const choice = await installEvent.userChoice;
      if (choice.outcome === 'accepted') markAppInstalled();
    } catch {
      setShowGuide(true);
    } finally {
      consumeInstallEvent(installEvent);
      setBusy(false);
    }
  }

  if (installed) return null;
  return (
    <aside ref={bannerRef} className="haru-install-banner no-print" aria-label="앱 설치 안내">
      <div className="haru-install-banner__row">
        <div>
          <strong>앱으로 더 편하게</strong>
        </div>
        <button type="button" onClick={install} disabled={busy}
          aria-expanded={showGuide} aria-controls={showGuide ? "haru-install-guide" : undefined}>
          {busy ? '여는 중…' : installEvent ? '앱 설치' : '설치 방법'}
        </button>
      </div>
      {showGuide && <div id="haru-install-guide" className="haru-install-banner__guide">
        {ios
          ? <p>Safari 공유 → 홈 화면에 추가</p>
          : safari
          ? <p>Safari 파일 → Dock에 추가</p>
          : <p>Chrome·삼성 인터넷 메뉴 → 앱 설치 또는 홈 화면에 추가</p>}
        <p>카카오톡 등에서는 ‘브라우저로 열기’를 먼저 눌러 주세요.</p>
        <p>이미 설치했다면 앱 아이콘으로 열어 주세요.</p>
      </div>}
    </aside>
  );
}
