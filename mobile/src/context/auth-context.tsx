// src/context/auth-context.tsx
// Real accounts through Supabase Auth. The app never sees or stores a password:
// Supabase checks it, and keeps the login session on the phone.
import type { Session } from '@supabase/supabase-js';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

import { supabase } from '../lib/supabase';

export type User = { id: string; name: string; email: string };
export type AuthResult = { ok: true } | { ok: false; message: string };
export type SignUpResult =
  | { ok: true; needsConfirmation: boolean }
  | { ok: false; message: string };

type AuthContextValue = {
  user: User | null;
  loading: boolean; // true while the app checks whether someone is already signed in
  signIn: (email: string, password: string) => Promise<AuthResult>;
  signUp: (name: string, email: string, password: string) => Promise<SignUpResult>;
  requestPasswordReset: (email: string) => Promise<AuthResult>;
  updateProfile: (name: string) => Promise<AuthResult>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<AuthResult>;
  deleteAccount: () => Promise<AuthResult>;
  signOut: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

type AuthProblem = { code?: string; message: string; status?: number };

function isNetworkProblem(e: AuthProblem): boolean {
  return e.status === 0 || /network|fetch/i.test(e.message);
}

// Turns Supabase's technical errors into messages a shopper can understand.
function friendlyMessage(e: AuthProblem): string {
  console.warn('[auth]', e.code, e.message); // technical detail goes to the developer log only
  if (isNetworkProblem(e)) return 'Could not connect. Check your internet connection and try again.';
  switch (e.code) {
    case 'invalid_credentials':
      return 'Incorrect email or password.';
    case 'email_not_confirmed':
      return 'Please confirm your email first. Check your inbox for the link.';
    case 'weak_password':
      return 'That password is too weak. Use at least 8 characters with a letter and a number.';
    case 'same_password':
      return 'Your new password must be different from the current one.';
    case 'over_email_send_rate_limit':
    case 'over_request_rate_limit':
      return 'Too many attempts. Please wait a little while and try again.';
    case 'email_address_not_authorized':
      return 'During development, emails can only be sent to the project owner’s address.';
    default:
      return 'Something went wrong. Please try again.';
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profileName, setProfileName] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // 1. Restore a saved session on launch, then keep listening for sign-in / sign-out.
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  // 2. Load the display name from our own profiles table.
  const userId = session?.user.id;
  useEffect(() => {
    if (!userId) {
      setProfileName(null);
      return;
    }
    let cancelled = false;
    supabase
      .from('profiles')
      .select('display_name')
      .eq('id', userId)
      .maybeSingle()
      .then(({ data }) => {
        if (!cancelled) setProfileName(data?.display_name ?? null);
      });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const email = session?.user.email ?? '';
  const metaName = session?.user.user_metadata?.display_name as string | undefined;
  const user: User | null = session
    ? {
        id: session.user.id,
        email,
        name: profileName ?? metaName ?? (email.split('@')[0] || 'Shopper'),
      }
    : null;

  const value: AuthContextValue = {
    user,
    loading,

    signIn: async (emailInput, password) => {
      const { error } = await supabase.auth.signInWithPassword({ email: emailInput, password });
      return error ? { ok: false, message: friendlyMessage(error) } : { ok: true };
    },

    signUp: async (name, emailInput, password) => {
      const { data, error } = await supabase.auth.signUp({
        email: emailInput,
        password,
        options: { data: { display_name: name } },
      });
      if (error) return { ok: false, message: friendlyMessage(error) };
      // With email confirmation on there is no session yet: the user must open the email link.
      // (For an address that already has an account, Supabase also answers "OK" on purpose,
      // so nobody can use this form to discover who is registered.)
      return { ok: true, needsConfirmation: data.session === null };
    },

    requestPasswordReset: async (emailInput) => {
      const { error } = await supabase.auth.resetPasswordForEmail(emailInput);
      // Always answer "OK" so the screen never reveals whether an account exists.
      if (error && isNetworkProblem(error)) return { ok: false, message: friendlyMessage(error) };
      return { ok: true };
    },

    updateProfile: async (name) => {
      if (!userId) return { ok: false, message: 'You are not signed in.' };
      const { error } = await supabase
        .from('profiles')
        .update({ display_name: name })
        .eq('id', userId);
      if (error) return { ok: false, message: friendlyMessage(error) };
      setProfileName(name);
      return { ok: true };
    },

    changePassword: async (currentPassword, newPassword) => {
      if (!email) return { ok: false, message: 'You are not signed in.' };
      // Prove the person knows the current password before allowing a change.
      const check = await supabase.auth.signInWithPassword({ email, password: currentPassword });
      if (check.error) {
        return {
          ok: false,
          message:
            check.error.code === 'invalid_credentials'
              ? 'Your current password is incorrect.'
              : friendlyMessage(check.error),
        };
      }
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      return error ? { ok: false, message: friendlyMessage(error) } : { ok: true };
    },

    deleteAccount: async () => {
      const { error } = await supabase.rpc('delete_my_account');
      if (error) return { ok: false, message: 'Could not delete your account. Please try again.' };
      await supabase.auth.signOut({ scope: 'local' }); // the account is gone, so clear this phone
      return { ok: true };
    },

    signOut: () => {
      void supabase.auth.signOut();
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}