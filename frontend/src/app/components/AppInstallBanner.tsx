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
          <strong>haru2026을 앱으로 설치하세요</strong>
          <p>홈 화면에서 한 번에 열고 기록하세요.</p>
        </div>
        <button type="button" onClick={install} disabled={busy}
          aria-expanded={showGuide} aria-controls={showGuide ? "haru-install-guide" : undefined}>
          {busy ? '설치창 여는 중…' : installEvent ? '앱 설치하기' : '설치 방법 보기'}
        </button>
      </div>
      {showGuide && <div id="haru-install-guide" className="haru-install-banner__guide">
        {ios
          ? <p>Safari에서 이 페이지를 열고, 공유 버튼 → ‘홈 화면에 추가’를 선택하세요.</p>
          : safari
          ? <p>Safari의 ‘파일’ 메뉴 → ‘Dock에 추가’를 선택하세요. 메뉴에 없다면 최신 Safari 또는 Chrome에서 열어 주세요.</p>
          : <p>Chrome 또는 Samsung Internet에서 이 페이지를 열고, 메뉴(⋮ 또는 ☰) → ‘앱 설치’ 또는 ‘홈 화면에 추가’를 선택하세요. 컴퓨터에서는 주소창의 설치 아이콘이나 브라우저 메뉴를 확인하세요.</p>}
        <p>다른 앱 안에서 보고 계시면 메뉴에서 ‘브라우저로 열기’를 먼저 선택하세요. 이미 설치했다면 홈 화면의 haru2026 아이콘으로 열어 주세요.</p>
      </div>}
    </aside>
  );
}
