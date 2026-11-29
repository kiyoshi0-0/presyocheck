// src/context/auth-context.tsx
// DEMO ONLY. Pretends to sign users in, entirely in memory. No real accounts, no password
// is stored or checked, and nothing leaves the phone. Replaced by Supabase Auth in Phase 4.
import { createContext, useContext, useRef, useState, type ReactNode } from 'react';

export type User = { name: string; email: string };
export type AuthResult = { ok: true } | { ok: false; message: string };

type AuthContextValue = {
  user: User | null;
  signIn: (email: string, password: string) => Promise<AuthResult>;
  signUp: (name: string, email: string, _password: string) => Promise<AuthResult>;
  requestPasswordReset: (email: string) => Promise<AuthResult>;
  updateProfile: (name: string) => Promise<AuthResult>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<AuthResult>;
  deleteAccount: () => Promise<AuthResult>;
  signOut: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

// Simulates the short wait of a real network request, so loading states can be tested.
const pause = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function nameFromEmail(email: string): string {
  const local = email.split('@')[0] || 'Shopper';
  return local.charAt(0).toUpperCase() + local.slice(1);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  // Demo "database" of accounts registered during this session: email -> name.
  const registered = useRef(new Map<string, string>());

  const value: AuthContextValue = {
    user,
    signIn: async (email, password) => {
      await pause(700);
      // Demo-only trigger so the error state can be tested.
      if (password === 'wrongpass1') {
        return { ok: false, message: 'Incorrect email or password.' };
      }
      setUser({ email, name: registered.current.get(email) ?? nameFromEmail(email) });
      return { ok: true };
    },
    signUp: async (name, email) => {
      await pause(900);
      if (registered.current.has(email)) {
        return { ok: false, message: 'An account with this email already exists.' };
      }
      registered.current.set(email, name);
      setUser({ email, name });
      return { ok: true };
    },
    requestPasswordReset: async () => {
      await pause(700);
      return { ok: true };
    },
    updateProfile: async (name) => {
      await pause(600);
      if (!user) return { ok: false, message: 'You are not signed in.' };
      registered.current.set(user.email, name);
      setUser({ ...user, name });
      return { ok: true };
    },
    changePassword: async (currentPassword) => {
      await pause(800);
      // Demo-only trigger so the error state can be tested.
      if (currentPassword === 'wrongpass1') {
        return { ok: false, message: 'Your current password is incorrect.' };
      }
      return { ok: true };
    },
    deleteAccount: async () => {
      await pause(900);
      if (!user) return { ok: false, message: 'You are not signed in.' };
      registered.current.delete(user.email);
      setUser(null);
      return { ok: true };
    },
    signOut: () => setUser(null),
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}