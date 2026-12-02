// Register at module evaluation so installation events are retained before React mounts.
export interface InstallEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}
const INSTALL_KEY = 'haru-pwa-installed';
const listeners = new Set<() => void>();
let media: MediaQueryList | undefined;
try { media = window.matchMedia?.('(display-mode: standalone)'); } catch { /* Optional installation detection must not block app startup. */ }
const isAppWindow = () => Boolean(media?.matches) ||
  Boolean((navigator as Navigator & { standalone?: boolean }).standalone);
function readInstalled() {
  try { return localStorage.getItem(INSTALL_KEY) === '1'; } catch { return false; }
}
function rememberInstalled(value: boolean) {
  try {
    if (value) localStorage.setItem(INSTALL_KEY, '1');
    else localStorage.removeItem(INSTALL_KEY);
  } catch { /* Installation works even if browser storage is unavailable. */ }
}
let state: { installed: boolean; installEvent: InstallEvent | null } = {
  installed: isAppWindow() || readInstalled(), installEvent: null,
};
if (isAppWindow()) rememberInstalled(true);
function emit() { listeners.forEach(listener => listener()); }
export function markAppInstalled() {
  rememberInstalled(true);
  state = { installed: true, installEvent: null };
  emit();
}
export function consumeInstallEvent(event: InstallEvent) {
  if (state.installEvent !== event) return;
  state = { ...state, installEvent: null };
  emit();
}
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  // A new install offer also clears an obsolete installation marker after uninstall.
  rememberInstalled(false);
  state = { installed: false, installEvent: event as InstallEvent };
  emit();
});
window.addEventListener('appinstalled', markAppInstalled);
const onModeChange = () => { if (isAppWindow()) markAppInstalled(); };
try {
  if (typeof media?.addEventListener === 'function') media.addEventListener('change', onModeChange);
  else media?.addListener?.(onModeChange); // Safari / iOS 13
} catch { /* The banner remains usable through browser installation events. */ }
window.addEventListener('storage', event => {
  if (event.key !== INSTALL_KEY && event.key !== null) return;
  state = { ...state, installed: isAppWindow() || readInstalled() };
  emit();
});
export const getAppInstallState = () => state;
export function subscribeAppInstall(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
