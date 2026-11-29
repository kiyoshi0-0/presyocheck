// src/context/submissions-context.tsx
// Holds the user's price submissions in memory. Replaced by Supabase later.
// Submissions NEVER change the displayed prices. They wait for administrator review.
import { createContext, useContext, useState, type ReactNode } from 'react';

import { storeNames, type StoreId } from '../lib/pricing';

export type SubmissionStatus = 'pending' | 'verified' | 'rejected';
export type ObservedWhen = 'today' | 'yesterday' | 'this_week';

export type PriceSubmission = {
  id: string;
  productId: string;
  store: StoreId;
  amount: number;
  observedWhen: ObservedWhen;
  note: string;
  submittedAt: number;
  status: SubmissionStatus;
};

export type NewSubmission = {
  productId: string;
  store: StoreId;
  amount: number;
  observedWhen: ObservedWhen;
  note: string;
};

export type SubmitResult = { ok: true } | { ok: false; message: string };

export const MAX_PENDING = 10;

type SubmissionsContextValue = {
  submissions: PriceSubmission[];
  pendingCount: number;
  submitPrice: (input: NewSubmission) => SubmitResult;
  withdraw: (id: string) => void;
  demoReview: (id: string, status: 'verified' | 'rejected') => void; // DEMO ONLY
};

const SubmissionsContext = createContext<SubmissionsContextValue | null>(null);

export function SubmissionsProvider({ children }: { children: ReactNode }) {
  const [submissions, setSubmissions] = useState<PriceSubmission[]>([]);
  const pendingCount = submissions.filter((s) => s.status === 'pending').length;

  const value: SubmissionsContextValue = {
    submissions,
    pendingCount,
    submitPrice: (input) => {
      const duplicate = submissions.some(
        (s) => s.status === 'pending' && s.productId === input.productId && s.store === input.store,
      );
      if (duplicate) {
        return {
          ok: false,
          message: `You already have a pending price for this product at ${storeNames[input.store]}. Withdraw it first, or wait for it to be reviewed.`,
        };
      }
      if (pendingCount >= MAX_PENDING) {
        return {
          ok: false,
          message: `You already have ${MAX_PENDING} submissions waiting for review. Please wait until some are reviewed.`,
        };
      }
      const submission: PriceSubmission = {
        ...input,
        id: `sub-${Date.now()}-${Math.floor(Math.random() * 100000)}`,
        submittedAt: Date.now(),
        status: 'pending',
      };
      setSubmissions((prev) => [submission, ...prev]);
      return { ok: true };
    },
    withdraw: (id) =>
      setSubmissions((prev) => prev.filter((s) => !(s.id === id && s.status === 'pending'))),
    demoReview: (id, status) =>
      setSubmissions((prev) =>
        prev.map((s) => (s.id === id && s.status === 'pending' ? { ...s, status } : s)),
      ),
  };

  return <SubmissionsContext.Provider value={value}>{children}</SubmissionsContext.Provider>;
}

export function useSubmissions(): SubmissionsContextValue {
  const ctx = useContext(SubmissionsContext);
  if (!ctx) throw new Error('useSubmissions must be used inside <SubmissionsProvider>');
  return ctx;
}