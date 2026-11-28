// src/lib/pricing.ts
// Price types and calculations. These are "pure functions": same input, same
// output, no screens involved. That makes them easy to test and reuse later.

import type { PriceStatus } from '../components/ui/status-badge';

export type StoreId = 'dali' | 'alfamart' | 'sevenEleven';

export const storeNames: Record<StoreId, string> = {
  dali: 'DALI',
  alfamart: 'Alfamart',
  sevenEleven: '7-Eleven',
};

export type StorePrice = {
  store: StoreId;
  amount: number | null; // null = no price recorded (never treated as 0)
  status: PriceStatus;
  updatedLabel: string; // later this will be calculated from the real date
};

export type Product = {
  id: string;
  name: string;
  brand: string;
  size: string;
  categoryId: string;
  prices: StorePrice[];
};

type PricedStorePrice = StorePrice & { amount: number };

export function formatPeso(amount: number): string {
  return `₱${amount.toFixed(2)}`;
}

// Only prices that actually exist can win. A missing price is skipped.
function withAmounts(prices: StorePrice[]): PricedStorePrice[] {
  return prices.filter((p): p is PricedStorePrice => p.amount !== null);
}

export function findCheapest(prices: StorePrice[]): PricedStorePrice | null {
  const available = withAmounts(prices);
  if (available.length === 0) return null;
  return available.reduce((best, p) => (p.amount < best.amount ? p : best));
}

// How much you save by choosing the cheapest store over the most expensive one.
export function priceGap(prices: StorePrice[]): number | null {
  const available = withAmounts(prices);
  if (available.length < 2) return null; // can't compare with fewer than 2 prices
  const amounts = available.map((p) => p.amount);
  return Math.max(...amounts) - Math.min(...amounts);
}

// How much more each other store costs compared with the cheapest one.
export function differencesFromCheapest(
  prices: StorePrice[],
): { store: StoreId; difference: number }[] {
  const cheapest = findCheapest(prices);
  if (!cheapest) return [];
  return withAmounts(prices)
    .filter((p) => p.store !== cheapest.store)
    .map((p) => ({ store: p.store, difference: p.amount - cheapest.amount }));
}