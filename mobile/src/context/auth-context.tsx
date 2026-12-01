// src/context/auth-context.tsx
// Real accounts through Supabase Auth. The app never sees or stores a password:
// Supabase checks it, and keeps the login session on the phone.
// Also handles the links in confirmation and password-reset emails.
import type { Session } from '@supabase/supabase-js';
import * as Linking from 'expo-linking';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

import { supabase } from '../lib/supabase';

export type User = { id: string; name: string; email: string };
export type AuthResult = { ok: true } | { ok: false; message: string };
export type SignUpResult =
  | { ok: true; needsConfirmation: boolean }
  | { ok: false; message: string };

export type LinkKind = 'recovery' | 'confirm';
export type LinkState = {
  kind: LinkKind;
  status: 'working' | 'ready' | 'error';
  message?: string;
};

type AuthContextValue = {
  user: User | null;
  loading: boolean; // true while the app checks whether someone is already signed in
  link: LinkState | null; // progress of an email link that opened the app
  dismissLink: () => void;
  signIn: (email: string, password: string) => Promise<AuthResult>;
  signUp: (name: string, email: string, password: string) => Promise<SignUpResult>;
  requestPasswordReset: (email: string) => Promise<AuthResult>;
  setNewPassword: (newPassword: string) => Promise<AuthResult>; // after a reset link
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
    case 'otp_expired':
      return 'This link has expired. Please request a new one.';
    case 'over_email_send_rate_limit':
    case 'over_request_rate_limit':
      return 'Too many attempts. Please wait a little while and try again.';
    case 'email_address_not_authorized':
      return 'During development, emails can only be sent to the project owner’s address.';
    default:
      return 'Something went wrong. Please try again.';
  }
}

// --- Email links -------------------------------------------------------------------------

// Which kind of email link is this? (null = not one of ours)
function linkKindOf(url: string): LinkKind | null {
  const path = url.split('#')[0].split('?')[0].replace(/\/+$/, '');
  if (path.endsWith('/reset-password')) return 'recovery';
  if (path.endsWith('/auth-callback')) return 'confirm';
  return null;
}

// Reads parameters from both the ?query and the #fragment parts of a link.
function linkParams(url: string): Record<string, string> {
  const result: Record<string, string> = {};
  const [beforeHash, hash = ''] = url.split('#');
  const query = beforeHash.split('?')[1] ?? '';
  for (const part of `${query}&${hash}`.split('&')) {
    if (!part) continue;
    const eq = part.indexOf('=');
    const key = eq === -1 ? part : part.slice(0, eq);
    const raw = eq === -1 ? '' : part.slice(eq + 1);
    try {
      result[decodeURIComponent(key)] = decodeURIComponent(raw.replace(/\+/g, ' '));
    } catch {
      // ignore a malformed piece
    }
  }
  return result;
}

function linkFailureMessage(kind: LinkKind, expired: boolean): string {
  if (kind === 'recovery') {
    return expired
      ? 'This reset link has expired. Please request a new one.'
      : 'This reset link is invalid or was already used. Please request a new one, and open it on this phone.';
  }
  return 'We could not finish signing you in from this link. Your email may already be confirmed, so try logging in. If you opened the link on a different phone, log in on this one instead.';
}

// Links already handled in this app session. A link can only be used once, so never twice.
const processedLinks = new Set<string>();

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profileName, setProfileName] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [link, setLink] = useState<LinkState | null>(null);
  const [handledUrl, setHandledUrl] = useState<string | null>(null);

  const url = Linking.useLinkingURL();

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

  // 2. When an email link opens the app, turn its one-time code into a login session.
  useEffect(() => {
    if (!url || processedLinks.has(url)) return;
    const kind = linkKindOf(url);
    if (!kind) return;

    processedLinks.add(url);
    setHandledUrl(url);
    setLink({ kind, status: 'working' });

    void (async () => {
      const params = linkParams(url);

      if (params.error || params.error_code) {
        console.warn('[auth-link]', params.error_code, params.error_description);
        setLink({
          kind,
          status: 'error',
          message: linkFailureMessage(kind, params.error_code === 'otp_expired'),
        });
        return;
      }

      try {
        if (params.code) {
          const { error } = await supabase.auth.exchangeCodeForSession(params.code);
          if (error) throw error;
        } else if (params.access_token && params.refresh_token) {
          const { error } = await supabase.auth.setSession({
            access_token: params.access_token,
            refresh_token: params.refresh_token,
          });
          if (error) throw error;
        } else {
          throw new Error('The link did not contain a code.');
        }
        setLink({ kind, status: 'ready' });
      } catch (e) {
        console.warn('[auth-link]', e);
        setLink({ kind, status: 'error', message: linkFailureMessage(kind, false) });
      }
    })();
  }, [url]);

  // 3. Load the display name from our own profiles table.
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

  // A link has just arrived but has not been processed yet: show "working", not "nothing".
  const incomingKind = url ? linkKindOf(url) : null;
  const effectiveLink: LinkState | null =
    incomingKind && url !== handledUrl ? { kind: incomingKind, status: 'working' } : link;

  const value: AuthContextValue = {
    user,
    loading,
    link: effectiveLink,
    dismissLink: () => setLink(null),

    signIn: async (emailInput, password) => {
      const { error } = await supabase.auth.signInWithPassword({ email: emailInput, password });
      return error ? { ok: false, message: friendlyMessage(error) } : { ok: true };
    },

    signUp: async (name, emailInput, password) => {
      const { data, error } = await supabase.auth.signUp({
        email: emailInput,
        password,
        options: {
          data: { display_name: name },
          emailRedirectTo: Linking.createURL('auth-callback'), // the confirm link opens the app
        },
      });
      if (error) return { ok: false, message: friendlyMessage(error) };
      // With email confirmation on there is no session yet: the user must open the email link.
      // (For an address that already has an account, Supabase also answers "OK" on purpose,
      // so nobody can use this form to discover who is registered.)
      return { ok: true, needsConfirmation: data.session === null };
    },

    requestPasswordReset: async (emailInput) => {
      const { error } = await supabase.auth.resetPasswordForEmail(emailInput, {
        redirectTo: Linking.createURL('reset-password'), // the reset link opens the app
      });
      // Always answer "OK" so the screen never reveals whether an account exists.
      if (error && isNetworkProblem(error)) return { ok: false, message: friendlyMessage(error) };
      return { ok: true };
    },

    setNewPassword: async (newPassword) => {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) return { ok: false, message: friendlyMessage(error) };
      void supabase.auth.signOut({ scope: 'others' }); // sign this account out everywhere else
      setLink(null);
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
      if (error) return { ok: false, message: friendlyMessage(error) };
      void supabase.auth.signOut({ scope: 'others' }); // sign this account out everywhere else
      return { ok: true };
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