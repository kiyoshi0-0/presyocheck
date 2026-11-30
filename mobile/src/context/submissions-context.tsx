// src/context/submissions-context.tsx
// The user's price submissions, saved in Supabase as PENDING rows in the `prices` table.
// A submission never changes the displayed prices: only an administrator can verify it.
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import { storeNames, type StoreId } from '../lib/pricing';
import { supabase } from '../lib/supabase';
import { useAuth } from './auth-context';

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

type Status = 'loading' | 'ready' | 'error';

// The database says seven_eleven, the app says sevenEleven.
const STORE_FROM_DB: Record<string, StoreId> = {
  dali: 'dali',
  alfamart: 'alfamart',
  seven_eleven: 'sevenEleven',
};
const STORE_TO_DB: Record<StoreId, string> = {
  dali: 'dali',
  alfamart: 'alfamart',
  sevenEleven: 'seven_eleven',
};

const DAY = 86_400_000;

function startOfDay(timestamp: number): number {
  const d = new Date(timestamp);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

// "Today" is left out so the SERVER stamps the time (a wrong phone clock can't break it).
// The other two are saved as approximate dates in the past.
function observedAtFor(when: ObservedWhen): string | undefined {
  if (when === 'today') return undefined;
  const days = when === 'yesterday' ? 1 : 4;
  return new Date(Date.now() - days * DAY).toISOString();
}

function observedWhenFrom(observedAt: number, submittedAt: number): ObservedWhen {
  const days = Math.round((startOfDay(submittedAt) - startOfDay(observedAt)) / DAY);
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  return 'this_week';
}

type Row = {
  id: string;
  product_id: string;
  store_id: string;
  amount: number | string | null;
  observed_at: string;
  note: string | null;
  status: string;
  created_at: string;
};

const COLUMNS = 'id, product_id, store_id, amount, observed_at, note, status, created_at';

function toSubmission(r: Row): PriceSubmission | null {
  const store = STORE_FROM_DB[r.store_id];
  if (!store || r.amount === null) return null;
  const submittedAt = new Date(r.created_at).getTime();
  return {
    id: r.id,
    productId: r.product_id,
    store,
    amount: Number(r.amount),
    observedWhen: observedWhenFrom(new Date(r.observed_at).getTime(), submittedAt),
    note: r.note ?? '',
    submittedAt,
    status: (r.status as SubmissionStatus) ?? 'pending',
  };
}

async function fetchSubmissions(userId: string): Promise<PriceSubmission[]> {
  const { data, error } = await supabase
    .from('prices')
    .select(COLUMNS)
    .eq('submitted_by', userId)
    .eq('source', 'user')
    .order('created_at', { ascending: false })
    .limit(200);
  if (error) throw error;
  return ((data ?? []) as Row[])
    .map(toSubmission)
    .filter((s): s is PriceSubmission => s !== null);
}

type DbError = { code?: string; message?: string } | null;

function isNetwork(e: DbError): boolean {
  return /network|fetch/i.test(e?.message ?? '');
}

function submitFailureMessage(e: DbError, store: StoreId): string {
  console.warn('[submissions]', e);
  if (isNetwork(e)) return 'Could not connect. Check your internet connection and try again.';
  if (e?.code === '23505') {
    return `You already have a pending price for this product at ${storeNames[store]}. Withdraw it first, or wait for it to be reviewed.`;
  }
  if (/too many pending/i.test(e?.message ?? '')) {
    return `You already have ${MAX_PENDING} submissions waiting for review. Please wait until some are reviewed.`;
  }
  if (e?.code === '23503') return 'This product is no longer available.';
  if (e?.code === '42501') {
    return 'Your submission was not accepted. Check that your phone’s date and time are correct, then try again.';
  }
  return 'Something went wrong. Please try again.';
}

type SubmissionsContextValue = {
  submissions: PriceSubmission[];
  pendingCount: number;
  status: Status;
  refreshing: boolean;
  reload: () => Promise<boolean>;
  refresh: () => Promise<boolean>;
  submitPrice: (input: NewSubmission) => Promise<SubmitResult>;
  withdraw: (id: string) => Promise<SubmitResult>;
};

const SubmissionsContext = createContext<SubmissionsContextValue | null>(null);

export function SubmissionsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id;

  const [submissions, setSubmissions] = useState<PriceSubmission[]>([]);
  const [status, setStatus] = useState<Status>('loading');
  const [refreshing, setRefreshing] = useState(false);
  const alive = useRef(true);

  const load = useCallback(
    async (quiet: boolean): Promise<boolean> => {
      if (!userId) return false;
      if (quiet) setRefreshing(true);
      else setStatus('loading');
      try {
        const fresh = await fetchSubmissions(userId);
        if (!alive.current) return false;
        setSubmissions(fresh);
        setStatus('ready');
        return true;
      } catch (e) {
        console.warn('[submissions]', e);
        if (alive.current && !quiet) setStatus('error');
        return false;
      } finally {
        if (alive.current && quiet) setRefreshing(false);
      }
    },
    [userId],
  );

  useEffect(() => {
    alive.current = true;
    if (userId) void load(false);
    return () => {
      alive.current = false;
    };
  }, [userId, load]);

  const value = useMemo<SubmissionsContextValue>(
    () => ({
      submissions,
      pendingCount: submissions.filter((s) => s.status === 'pending').length,
      status,
      refreshing,
      reload: () => load(false),
      refresh: () => load(true),

      submitPrice: async (input) => {
        if (!userId) return { ok: false, message: 'You are not signed in.' };

        const payload: Record<string, unknown> = {
          product_id: input.productId,
          store_id: STORE_TO_DB[input.store],
          amount: input.amount,
          source: 'user',
          status: 'pending',
          submitted_by: userId,
          note: input.note ? input.note : null,
        };
        const observedAt = observedAtFor(input.observedWhen);
        if (observedAt) payload.observed_at = observedAt;

        const { data, error } = await supabase
          .from('prices')
          .insert(payload)
          .select(COLUMNS)
          .single();

        if (error || !data) return { ok: false, message: submitFailureMessage(error, input.store) };

        const saved = toSubmission(data as Row);
        if (saved) setSubmissions((prev) => [saved, ...prev]);
        return { ok: true };
      },

      withdraw: async (id) => {
        const { data, error } = await supabase.from('prices').delete().eq('id', id).select('id');
        if (error) {
          console.warn('[submissions]', error);
          return {
            ok: false,
            message: isNetwork(error)
              ? 'Could not connect. Check your internet connection and try again.'
              : 'Could not withdraw this submission. Please try again.',
          };
        }
        if (!data || data.length === 0) {
          // It was probably reviewed in the meantime, so it can no longer be withdrawn.
          void load(true);
          return { ok: false, message: 'This submission has already been reviewed.' };
        }
        setSubmissions((prev) => prev.filter((s) => s.id !== id));
        return { ok: true };
      },
    }),
    [submissions, status, refreshing, load, userId],
  );

  return <SubmissionsContext.Provider value={value}>{children}</SubmissionsContext.Provider>;
}

export function useSubmissions(): SubmissionsContextValue {
  const ctx = useContext(SubmissionsContext);
  if (!ctx) throw new Error('useSubmissions must be used inside <SubmissionsProvider>');
  return ctx;
}