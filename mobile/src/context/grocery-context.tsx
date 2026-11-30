// src/context/grocery-context.tsx
// The user's grocery lists, saved in Supabase. Row Level Security in the database
// guarantees each person can only ever read and change their OWN lists.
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
import { Alert } from 'react-native';

import { supabase } from '../lib/supabase';
import { useAuth } from './auth-context';

export type GroceryItem = {
  id: string;
  productId: string | null; // set when the item is a known product
  customName: string | null; // set when the user typed their own item
  quantity: number;
  note: string;
  purchased: boolean;
  actualPrice: number | null; // what the user really paid (optional)
};

export type GroceryList = {
  id: string;
  name: string;
  createdAt: number;
  items: GroceryItem[];
};

export type ItemChanges = Partial<
  Pick<GroceryItem, 'quantity' | 'note' | 'purchased' | 'actualPrice'>
>;

export type NewItemInput = { productId?: string; customName?: string; quantity?: number };

type Status = 'loading' | 'ready' | 'error';

const MAX_QUANTITY = 99;

function clampQuantity(q: number): number {
  return Math.min(MAX_QUANTITY, Math.max(1, Math.round(q)));
}

// --- Rows as they come from the database -------------------------------------------------

type ItemRow = {
  id: string;
  list_id: string;
  product_id: string | null;
  custom_name: string | null;
  quantity: number;
  note: string;
  purchased: boolean;
  actual_price: number | string | null;
  created_at: string;
};

type ListRow = { id: string; name: string; created_at: string; grocery_items: ItemRow[] | null };

const ITEM_COLUMNS =
  'id, list_id, product_id, custom_name, quantity, note, purchased, actual_price, created_at';

function toItem(r: ItemRow): GroceryItem {
  return {
    id: r.id,
    productId: r.product_id,
    customName: r.custom_name,
    quantity: r.quantity,
    note: r.note,
    purchased: r.purchased,
    actualPrice: r.actual_price === null ? null : Number(r.actual_price),
  };
}

function toList(r: ListRow): GroceryList {
  const items = [...(r.grocery_items ?? [])]
    .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
    .map(toItem);
  return { id: r.id, name: r.name, createdAt: new Date(r.created_at).getTime(), items };
}

async function fetchLists(): Promise<GroceryList[]> {
  const { data, error } = await supabase
    .from('grocery_lists')
    .select(`id, name, created_at, grocery_items(${ITEM_COLUMNS})`)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return ((data ?? []) as unknown as ListRow[]).map(toList);
}

// --- The shared value -------------------------------------------------------------------

type GroceryContextValue = {
  lists: GroceryList[];
  status: Status;
  refreshing: boolean;
  reload: () => Promise<boolean>; // full reload with a loading state (used by "Try again")
  refresh: () => Promise<boolean>; // quiet reload for pull-to-refresh; false if it failed
  createList: (name: string) => Promise<string | null>;
  renameList: (id: string, name: string) => void;
  deleteList: (id: string) => void;
  addItem: (listId: string, input: NewItemInput) => void;
  updateItem: (listId: string, itemId: string, changes: ItemChanges) => void;
  removeItem: (listId: string, itemId: string) => void;
};

const GroceryContext = createContext<GroceryContextValue | null>(null);

export function GroceryProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id;

  const [lists, setListsState] = useState<GroceryList[]>([]);
  const [status, setStatus] = useState<Status>('loading');
  const [refreshing, setRefreshing] = useState(false);

  // listsRef always holds the newest lists, so queued jobs never act on stale data.
  const listsRef = useRef<GroceryList[]>([]);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const alive = useRef(true);

  const setLists = useCallback((next: GroceryList[] | ((prev: GroceryList[]) => GroceryList[])) => {
    const value = typeof next === 'function' ? next(listsRef.current) : next;
    listsRef.current = value;
    setListsState(value);
  }, []);

  // All saves run one after another, in the order the user did them.
  const enqueue = useCallback(<T,>(job: () => Promise<T>): Promise<T> => {
    const run = queue.current.then(job);
    queue.current = run.catch(() => undefined);
    return run;
  }, []);

  const load = useCallback(
    async (quiet: boolean): Promise<boolean> => {
      if (quiet) setRefreshing(true);
      else setStatus('loading');
      try {
        const fresh = await fetchLists();
        if (!alive.current) return false;
        setLists(fresh);
        setStatus('ready');
        return true;
      } catch (e) {
        console.warn('[lists]', e); // technical detail goes to the developer log only
        if (alive.current && !quiet) setStatus('error');
        return false;
      } finally {
        if (alive.current && quiet) setRefreshing(false);
      }
    },
    [setLists],
  );

  useEffect(() => {
    alive.current = true;
    if (userId) void load(false);
    return () => {
      alive.current = false;
    };
  }, [userId, load]);

  // Something failed to save: explain, then quietly reload so the screen matches the database.
  const reportFailure = useCallback(
    (e: unknown) => {
      console.warn('[lists]', e);
      const err = e as { code?: string; message?: string } | null;
      let message = 'Something went wrong while saving.';
      if (err?.code === 'P0001' && err.message) message = err.message; // our own limit messages
      else if (/network|fetch/i.test(err?.message ?? '')) {
        message = 'Could not connect. Check your internet connection.';
      }
      Alert.alert('Could not save your change', `${message} Please try again.`);
      void load(true);
    },
    [load],
  );

  const value = useMemo<GroceryContextValue>(() => {
    const patchItem = (
      listId: string,
      itemId: string,
      change: (item: GroceryItem) => GroceryItem,
    ) =>
      setLists((prev) =>
        prev.map((l) =>
          l.id === listId
            ? { ...l, items: l.items.map((i) => (i.id === itemId ? change(i) : i)) }
            : l,
        ),
      );

    return {
      lists,
      status,
      refreshing,
      reload: () => load(false),
      refresh: () => load(true),

      createList: (name) =>
        enqueue(async () => {
          const { data, error } = await supabase
            .from('grocery_lists')
            .insert({ name })
            .select('id, name, created_at')
            .single();
          if (error || !data) {
            reportFailure(error ?? new Error('No data returned'));
            return null;
          }
          const row = data as { id: string; name: string; created_at: string };
          setLists((prev) => [
            { id: row.id, name: row.name, createdAt: new Date(row.created_at).getTime(), items: [] },
            ...prev,
          ]);
          return row.id;
        }),

      renameList: (id, name) => {
        setLists((prev) => prev.map((l) => (l.id === id ? { ...l, name } : l)));
        void enqueue(async () => {
          const { error } = await supabase.from('grocery_lists').update({ name }).eq('id', id);
          if (error) reportFailure(error);
        });
      },

      deleteList: (id) => {
        setLists((prev) => prev.filter((l) => l.id !== id));
        void enqueue(async () => {
          // The list's items are removed by the database automatically.
          const { error } = await supabase.from('grocery_lists').delete().eq('id', id);
          if (error) reportFailure(error);
        });
      },

      addItem: (listId, input) => {
        void enqueue(async () => {
          const list = listsRef.current.find((l) => l.id === listId);
          if (!list) return;
          const quantity = clampQuantity(input.quantity ?? 1);

          // The same catalog product twice? Raise the quantity instead of adding a second line.
          const existing = input.productId
            ? list.items.find((i) => i.productId === input.productId)
            : undefined;
          if (existing) {
            const next = clampQuantity(existing.quantity + quantity);
            patchItem(listId, existing.id, (i) => ({ ...i, quantity: next }));
            const { error } = await supabase
              .from('grocery_items')
              .update({ quantity: next })
              .eq('id', existing.id);
            if (error) reportFailure(error);
            return;
          }

          const { data, error } = await supabase
            .from('grocery_items')
            .insert({
              list_id: listId,
              product_id: input.productId ?? null,
              custom_name: input.customName ?? null,
              quantity,
            })
            .select(ITEM_COLUMNS)
            .single();
          if (error || !data) {
            reportFailure(error ?? new Error('No data returned'));
            return;
          }
          const item = toItem(data as unknown as ItemRow);
          setLists((prev) =>
            prev.map((l) => (l.id === listId ? { ...l, items: [...l.items, item] } : l)),
          );
        });
      },

      updateItem: (listId, itemId, changes) => {
        patchItem(listId, itemId, (i) => ({
          ...i,
          ...changes,
          quantity: clampQuantity(changes.quantity ?? i.quantity),
        }));

        const payload: Record<string, unknown> = {};
        if (changes.quantity !== undefined) payload.quantity = clampQuantity(changes.quantity);
        if (changes.note !== undefined) payload.note = changes.note;
        if (changes.purchased !== undefined) payload.purchased = changes.purchased;
        if (changes.actualPrice !== undefined) payload.actual_price = changes.actualPrice;
        if (Object.keys(payload).length === 0) return;

        void enqueue(async () => {
          const { error } = await supabase.from('grocery_items').update(payload).eq('id', itemId);
          if (error) reportFailure(error);
        });
      },

      removeItem: (listId, itemId) => {
        setLists((prev) =>
          prev.map((l) =>
            l.id === listId ? { ...l, items: l.items.filter((i) => i.id !== itemId) } : l,
          ),
        );
        void enqueue(async () => {
          const { error } = await supabase.from('grocery_items').delete().eq('id', itemId);
          if (error) reportFailure(error);
        });
      },
    };
  }, [lists, status, refreshing, load, enqueue, reportFailure, setLists]);

  return <GroceryContext.Provider value={value}>{children}</GroceryContext.Provider>;
}

export function useGrocery(): GroceryContextValue {
  const ctx = useContext(GroceryContext);
  if (!ctx) throw new Error('useGrocery must be used inside <GroceryProvider>');
  return ctx;
}