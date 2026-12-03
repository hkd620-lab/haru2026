import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router';
import { httpsCallable } from 'firebase/functions';
import { useAuth } from '../contexts/AuthContext';
import { createViewId } from '../utils/visitView';
import { auth, functions } from '../config/firebase';

// Auth/redirect screens are not service views. Query/hash changes and rerenders are not new screens.
const excluded = new Set(['/login', '/auth/callback', '/email-verification']);
const sendView = httpsCallable(functions, 'recordServiceView');

export function VisitTracker() {
  const { user, loading } = useAuth();
  const { pathname } = useLocation();
  const current = useRef<{ key: string; id: string; openedPerf: number; sent: boolean; pending: boolean; attempts: number } | null>(null);
  useEffect(() => {
    if (loading || !user || (user.providerIds?.includes('password') && user.emailVerified === false) || excluded.has(pathname)) { current.current = null; return; }
    const key = `${user.uid}:${pathname}`;
    if (current.current?.key !== key) {
      const id = createViewId();
      if (!id) return;
      current.current = { key, id, openedPerf: performance.now(), sent: false, pending: false, attempts: 0 };
    }
    const view = current.current;
    let disposed = false;
    const send = async () => {
      if (disposed || document.visibilityState !== 'visible' || view.sent || view.pending || view.attempts >= 5 || auth.currentUser?.uid !== user.uid) return;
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
    const initial = window.setTimeout(() => { void send(); }, 300);
    const retry = () => { void send(); };
    document.addEventListener('visibilitychange', retry);
    window.addEventListener('online', retry);
    const timer = window.setInterval(retry, 30_000);
    return () => {
      disposed = true;
      clearInterval(timer);
      clearTimeout(initial);
      document.removeEventListener('visibilitychange', retry);
      window.removeEventListener('online', retry);
    };
  }, [user?.uid, user?.emailVerified, user?.providerIds?.join(','), loading, pathname]);
  return null;
}
