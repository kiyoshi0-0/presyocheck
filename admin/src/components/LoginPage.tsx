import { useState } from 'react';
import type { FormEvent } from 'react';
import { supabase } from '../lib/supabase';
import { ThemeToggle } from './ThemeToggle';

export function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setMessage('');
    if (!email.trim() || !password) {
      setMessage('Enter your email and password.');
      return;
    }
    setBusy(true);
    const result = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    setBusy(false);
    if (result.error) {
      console.warn('[admin sign-in]', result.error.code, result.error.message);
      setMessage(
        result.error.code === 'invalid_credentials'
          ? 'Incorrect email or password.'
          : 'Could not sign in. Please try again.',
      );
    }
  }

  return (
    <div className="center-screen">
      <div className="floating-theme">
        <ThemeToggle />
      </div>
      <form className="card login" onSubmit={submit} noValidate>
        <div className="logo">🛒</div>
        <h1>PresyoCheck Admin</h1>
        <p className="muted">Sign in with your administrator account.</p>

        {message ? <div className="error-box">{message}</div> : null}

        <div className="field">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        <button className="btn btn-primary wide" type="submit" disabled={busy}>
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </div>
  );
}