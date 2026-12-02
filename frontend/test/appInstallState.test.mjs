import test from 'node:test';
import assert from 'node:assert/strict';

test('installation lifecycle retains early offers, handles cancellation and persists completion', async () => {
  const browser = new EventTarget();
  const media = new EventTarget();
  media.matches = false;
  browser.matchMedia = () => media;
  const data = new Map();
  const storage = {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
    removeItem: key => data.delete(key),
  };
  Object.defineProperty(globalThis, 'window', { value: browser, configurable: true });
  Object.defineProperty(globalThis, 'navigator', { value: {}, configurable: true });
  Object.defineProperty(globalThis, 'localStorage', { value: storage, configurable: true });
  const state = await import('../src/app/services/appInstallState.ts');
  assert.equal(state.getAppInstallState().installed, false);
  const early = new Event('beforeinstallprompt', { cancelable: true });
  browser.dispatchEvent(early);
  assert.equal(early.defaultPrevented, true);
  assert.equal(state.getAppInstallState().installEvent, early);
  let notifications = 0;
  const unsubscribe = state.subscribeAppInstall(() => notifications++);
  state.consumeInstallEvent(early);
  assert.equal(state.getAppInstallState().installed, false, 'cancellation must keep banner');
  assert.equal(state.getAppInstallState().installEvent, null);
  state.markAppInstalled();
  assert.equal(state.getAppInstallState().installed, true);
  assert.equal(storage.getItem('haru-pwa-installed'), '1');
  const reoffer = new Event('beforeinstallprompt', { cancelable: true });
  browser.dispatchEvent(reoffer);
  assert.equal(state.getAppInstallState().installed, false, 'reinstall offer clears stale marker');
  assert.equal(storage.getItem('haru-pwa-installed'), null);
  state.consumeInstallEvent(early);
  assert.equal(state.getAppInstallState().installEvent, reoffer, 'old prompt cannot clear newer offer');
  browser.dispatchEvent(new Event('appinstalled'));
  assert.equal(state.getAppInstallState().installed, true);
  media.matches = true;
  media.dispatchEvent(new Event('change'));
  assert.equal(state.getAppInstallState().installed, true);
  assert.ok(notifications >= 5);
  unsubscribe();
  storage.getItem = () => { throw new Error('storage blocked'); };
  storage.setItem = () => { throw new Error('storage blocked'); };
  storage.removeItem = () => { throw new Error('storage blocked'); };
  assert.doesNotThrow(() => browser.dispatchEvent(new Event('beforeinstallprompt', { cancelable: true })));
  assert.doesNotThrow(() => state.markAppInstalled());
});


test('legacy iOS media query listeners do not prevent module startup', async () => {
  const browser = new EventTarget();
  let callback;
  const media = { matches: false, addListener: listener => { callback = listener; } };
  browser.matchMedia = () => media;
  Object.defineProperty(globalThis, 'window', { value: browser, configurable: true });
  Object.defineProperty(globalThis, 'localStorage', { value: {
    getItem: () => null, setItem: () => {}, removeItem: () => {},
  }, configurable: true });
  const state = await import('../src/app/services/appInstallState.ts?legacy');
  assert.equal(state.getAppInstallState().installed, false);
  assert.equal(typeof callback, 'function');
  media.matches = true;
  callback();
  assert.equal(state.getAppInstallState().installed, true);
});

test('unavailable matchMedia does not prevent module startup', async () => {
  const browser = new EventTarget();
  browser.matchMedia = () => { throw new Error('not supported'); };
  Object.defineProperty(globalThis, 'window', { value: browser, configurable: true });
  const state = await import('../src/app/services/appInstallState.ts?unsupported');
  assert.equal(state.getAppInstallState().installed, false);
  browser.dispatchEvent(new Event('appinstalled'));
  assert.equal(state.getAppInstallState().installed, true);
});
