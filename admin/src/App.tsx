import type { Session } from '@supabase/supabase-js';
import { useEffect, useState } from 'react';
import { Dashboard } from './components/Dashboard';
import { LoginPage } from './components/LoginPage';
import { supabase } from './lib/supabase';

type Access = 'checking' | 'admin' | 'denied' | 'error';

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [access, setAccess] = useState<Access>('checking');

  useEffect(() => {
    document.title = 'PresyoCheck Admin';
  }, []);

  // Restore a session for this browser tab, then listen for sign-in and sign-out.
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => data.subscription.unsubscribe();
  }, []);

  // Is this account an administrator? (This is a convenience check for the screen.
  // The real protection is the database rules, which refuse every admin action otherwise.)
  const userId = session?.user.id;
  useEffect(() => {
    if (!userId) {
      setAccess('checking');
      return;
    }
    let cancelled = false;
    setAccess('checking');
    supabase
      .from('profiles')
      .select('role')
      .eq('id', userId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) setAccess('error');
        else setAccess(data?.role === 'admin' ? 'admin' : 'denied');
      });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  if (!ready) {
    return (
      <div className="center-screen">
        <p className="muted">Loading…</p>
      </div>
    );
  }

  if (!session) return <LoginPage />;

  if (access === 'checking') {
    return (
      <div className="center-screen">
        <p className="muted">Checking permissions…</p>
      </div>
    );
  }

  if (access !== 'admin') {
    return (
      <div className="center-screen">
        <div className="card login">
          <div className="logo">🚫</div>
          <h1>{access === 'denied' ? 'Not an administrator' : 'Could not check permissions'}</h1>
          <p className="muted">
            {access === 'denied'
              ? `${session.user.email} does not have administrator access.`
              : 'Check your connection and sign in again.'}
          </p>
          <button className="btn btn-primary wide" onClick={() => void supabase.auth.signOut()}>
            Sign out
          </button>
        </div>
      </div>
    );
  }

  return <Dashboard email={session.user.email ?? ''} />;
}