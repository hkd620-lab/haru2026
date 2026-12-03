import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router';
import { httpsCallable } from 'firebase/functions';
import { useAuth } from '../contexts/AuthContext';
import { createViewId } from '../utils/visitView';
import { auth, functions } from '../config/firebase';

// Auth/redirect screens are not service views. Query/hash changes and rerenders are not new screens.
const excluded = new Set(['/login', '/auth/callback', '/email-verification']);
const koreaDay = () => new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10);
const sendView = httpsCallable(functions, 'recordServiceView');

export function VisitTracker() {
  const { user, loading } = useAuth();
  const { pathname } = useLocation();
  const current = useRef<{ key: string; day: string; id: string; openedPerf: number; sent: boolean; pending: boolean; attempts: number } | null>(null);
  useEffect(() => {
    if (loading || !user || (user.providerIds?.includes('password') && user.emailVerified === false) || excluded.has(pathname)) { current.current = null; return; }
    const key = `${user.uid}:${pathname}`;
    if (current.current?.key !== key) {
      const id = createViewId();
      if (!id) return;
      current.current = { key, day: koreaDay(), id, openedPerf: performance.now(), sent: false, pending: false, attempts: 0 };
    }
    const view = current.current;
    let disposed = false;
    const send = async (allowNewDay = false) => {
      if (disposed || document.visibilityState !== 'visible' || view.pending || auth.currentUser?.uid !== user.uid) return;
      // Retained tabs count again when used on a new KST date.
      if (view.day !== koreaDay()) {
        if (!allowNewDay) return;
        const id = createViewId();
        if (!id) return;
        view.day = koreaDay(); view.id = id; view.openedPerf = performance.now(); view.sent = false; view.attempts = 0;
      }
      if (view.sent || view.attempts >= 5) return;
      view.pending = true;
      view.attempts++;
      try { await sendView({ viewId: view.id, ageMs: Math.max(0, Math.floor(performance.now() - view.openedPerf)) }); view.sent = true; }
      catch (error) {
        const code = (error as { code?: string }).code;
        if (!['functions/unavailable', 'functions/deadline-exceeded', 'functions/internal', 'functions/resource-exhausted'].includes(code ?? '')) view.sent = true;
      }
      finally { view.pending = false; }
    };
    // Let route redirects settle before counting a rendered service screen.
    const initial = window.setTimeout(() => { void send(true); }, 300);
    const retry = () => { void send(); };
    const activity = () => { void send(true); };
    const interaction = () => { if (view.day !== koreaDay()) void send(true); };
    document.addEventListener('visibilitychange', activity);
    window.addEventListener('online', activity);
    window.addEventListener('pointerdown', interaction);
    window.addEventListener('keydown', interaction);
    const timer = window.setInterval(retry, 30_000);
    return () => {
      disposed = true;
      clearInterval(timer);
      clearTimeout(initial);
      document.removeEventListener('visibilitychange', activity);
      window.removeEventListener('online', activity);
      window.removeEventListener('pointerdown', interaction);
      window.removeEventListener('keydown', interaction);
    };
  }, [user?.uid, user?.emailVerified, user?.providerIds?.join(','), loading, pathname]);
  return null;
}
