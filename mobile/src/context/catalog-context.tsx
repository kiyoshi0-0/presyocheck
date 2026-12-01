// src/context/catalog-context.tsx
// Downloads the catalog (categories, products, current prices) from Supabase and shares it
// with every screen. Prices come from the `current_prices` view: only VERIFIED prices, newest
// first, and "outdated" is calculated by the database from the price's date.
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

import type { PriceStatus } from '../components/ui/status-badge';
import { daysAgoLabel } from '../lib/dates';
import type { Product, StoreId, StorePrice } from '../lib/pricing';
import { supabase } from '../lib/supabase';

export type Category = { id: string; name: string; emoji: string };
type Status = 'loading' | 'ready' | 'error';

type CatalogValue = {
  status: Status;
  errorMessage: string;
  categories: Category[];
  products: Product[];
  getProduct: (id: string | undefined) => Product | undefined;
  refreshing: boolean;
  reload: () => Promise<void>; // full reload with the loading screen (used by "Try again")
  refresh: () => Promise<boolean>; // quiet reload for pull-to-refresh; false if it failed
};

// The database says seven_eleven, the app says sevenEleven.
const STORE_FROM_DB: Record<string, StoreId> = {
  dali: 'dali',
  alfamart: 'alfamart',
  seven_eleven: 'sevenEleven',
};
const STORE_ORDER: StoreId[] = ['dali', 'alfamart', 'sevenEleven'];

type CategoryRow = { id: string; name: string; emoji: string };
type ProductRow = {
  id: string;
  name: string;
  brand: string;
  size: string;
  category_id: string;
  image_path: string | null;
};
type PriceRow = {
  product_id: string;
  store_id: string;
  amount: number | string | null;
  observed_at: string;
  display_status: string;
};

// Turns a file name in the public photo bucket into a web address the app can show.
function imageUrlFor(path: string | null): string | null {
  if (!path) return null;
  return supabase.storage.from('product-images').getPublicUrl(path).data.publicUrl;
}

// NOTE: the API returns at most 1000 rows per request. That is plenty for the MVP;
// when the catalog grows beyond that, this function needs paging.
async function fetchCatalog(): Promise<{ categories: Category[]; products: Product[] }> {
  const [cats, prods, prices] = await Promise.all([
    supabase.from('categories').select('id, name, emoji').order('sort_order'),
    supabase
      .from('products')
      .select('id, name, brand, size, category_id, image_path')
      .eq('is_active', true)
      .order('name')
      .order('size'),
    supabase.from('current_prices').select('product_id, store_id, amount, observed_at, display_status'),
  ]);

  const failure = cats.error ?? prods.error ?? prices.error;
  if (failure) throw failure;

  // Group the prices: product -> store -> price row
  const byProduct = new Map<string, Map<StoreId, PriceRow>>();
  for (const row of (prices.data ?? []) as PriceRow[]) {
    const store = STORE_FROM_DB[row.store_id];
    if (!store) continue; // a store this version of the app doesn't know: ignore it
    const stores = byProduct.get(row.product_id) ?? new Map<StoreId, PriceRow>();
    stores.set(store, row);
    byProduct.set(row.product_id, stores);
  }

  const products: Product[] = ((prods.data ?? []) as ProductRow[]).map((p) => {
    let newest: number | null = null;

    const storePrices: StorePrice[] = STORE_ORDER.map((store) => {
      const row = byProduct.get(p.id)?.get(store);
      if (!row || row.amount === null) {
        return { store, amount: null, status: 'no_price', updatedLabel: 'No price recorded' };
      }
      const seen = new Date(row.observed_at).getTime();
      if (newest === null || seen > newest) newest = seen;
      const status: PriceStatus = row.display_status === 'outdated' ? 'outdated' : 'verified';
      return {
        store,
        amount: Number(row.amount),
        status,
        updatedLabel: `Updated ${daysAgoLabel(seen)}`,
      };
    });

    return {
      id: p.id,
      name: p.name,
      brand: p.brand,
      size: p.size,
      categoryId: p.category_id,
      imageUrl: imageUrlFor(p.image_path),
      updatedAt: newest,
      prices: storePrices,
    };
  });

  return { categories: (cats.data ?? []) as CategoryRow[], products };
}

function friendlyMessage(e: unknown): string {
  const text = e instanceof Error ? e.message : String((e as { message?: string })?.message ?? '');
  if (/network|fetch|timed? ?out/i.test(text)) {
    return 'Could not connect. Check your internet connection and try again.';
  }
  return 'Could not load the product catalog. Please try again.';
}

const CatalogContext = createContext<CatalogValue | null>(null);

export function CatalogProvider({ enabled, children }: { enabled: boolean; children: ReactNode }) {
  const [status, setStatus] = useState<Status>('loading');
  const [errorMessage, setErrorMessage] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const latestRequest = useRef(0); // ignores answers from outdated requests

  const run = useCallback(async (quiet: boolean): Promise<boolean> => {
    const requestId = ++latestRequest.current;
    if (quiet) setRefreshing(true);
    else setStatus('loading');

    try {
      const data = await fetchCatalog();
      if (requestId !== latestRequest.current) return false;
      setCategories(data.categories);
      setProducts(data.products);
      setErrorMessage('');
      setStatus('ready');
      return true;
    } catch (e) {
      console.warn('[catalog]', e); // technical detail goes to the developer log only
      if (requestId !== latestRequest.current) return false;
      if (!quiet) {
        setErrorMessage(friendlyMessage(e));
        setStatus('error');
      }
      return false;
    } finally {
      if (quiet && requestId === latestRequest.current) setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (enabled) void run(false);
    return () => {
      latestRequest.current += 1; // cancel whatever is in flight
    };
  }, [enabled, run]);

  const value = useMemo<CatalogValue>(() => {
    const byId = new Map(products.map((p) => [p.id, p]));
    return {
      status,
      errorMessage,
      categories,
      products,
      getProduct: (id) => (id ? byId.get(id) : undefined),
      refreshing,
      reload: async () => {
        await run(false);
      },
      refresh: () => run(true),
    };
  }, [status, errorMessage, categories, products, refreshing, run]);

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}

export function useCatalog(): CatalogValue {
  const ctx = useContext(CatalogContext);
  if (!ctx) throw new Error('useCatalog must be used inside <CatalogProvider>');
  return ctx;
}