// src/lib/list-totals.ts
// Calculates store totals for a grocery list. Pure logic: no screens, no database.
// Pass in a lookup function so this keeps working when products come from Supabase later.

import type { GroceryItem } from '../context/grocery-context';
import { findCheapest, type Product, type StoreId } from './pricing';

export const ALL_STORES: StoreId[] = ['dali', 'alfamart', 'sevenEleven'];

export type StoreTotal = {
  store: StoreId;
  total: number; // sum of the items this store HAS prices for
  pricedCount: number; // how many comparable items this store has a price for
  missingNames: string[]; // comparable items this store has NO price for
  complete: boolean; // true only if the store has a price for every comparable item
  outdatedCount: number; // prices used in the total that are marked outdated
  unverifiedCount: number; // prices used that are user-submitted (not yet verified)
};

export type BestPick = {
  itemId: string;
  name: string;
  quantity: number;
  store: StoreId;
  unitPrice: number;
  lineTotal: number;
};

export type ExcludedItem = {
  name: string;
  reason: 'custom' | 'no_prices' | 'unavailable';
};

export type ListSummary = {
  stores: StoreTotal[];
  winner: StoreTotal | null; // lowest total among stores that have EVERY price
  picks: BestPick[]; // cheapest store for each item
  mixedTotal: number | null; // total if each item is bought at its cheapest store
  savings: number | null; // winner.total minus mixedTotal (never negative)
  comparableCount: number;
  excluded: ExcludedItem[];
};

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function label(product: Product): string {
  return `${product.name} ${product.size}`;
}

export function summarizeList(
  items: GroceryItem[],
  getProduct: (id: string) => Product | undefined,
): ListSummary {
  const excluded: ExcludedItem[] = [];
  const comparable: { item: GroceryItem; product: Product }[] = [];

  for (const item of items) {
    if (!item.productId) {
      excluded.push({ name: item.customName ?? 'Custom item', reason: 'custom' });
      continue;
    }
    const product = getProduct(item.productId);
    if (!product) {
      excluded.push({ name: 'Unavailable product', reason: 'unavailable' });
      continue;
    }
    if (!findCheapest(product.prices)) {
      excluded.push({ name: label(product), reason: 'no_prices' });
      continue;
    }
    comparable.push({ item, product });
  }

  const stores: StoreTotal[] = ALL_STORES.map((store) => {
    let total = 0;
    let pricedCount = 0;
    let outdatedCount = 0;
    let unverifiedCount = 0;
    const missingNames: string[] = [];

    for (const { item, product } of comparable) {
      const p = product.prices.find((x) => x.store === store);
      if (!p || p.amount === null) {
        missingNames.push(label(product));
        continue;
      }
      total += p.amount * item.quantity;
      pricedCount += 1;
      if (p.status === 'outdated') outdatedCount += 1;
      if (p.status === 'user_submitted') unverifiedCount += 1;
    }

    return {
      store,
      total: round2(total),
      pricedCount,
      missingNames,
      complete: comparable.length > 0 && missingNames.length === 0,
      outdatedCount,
      unverifiedCount,
    };
  });

  // Only stores that have a price for every item can be compared fairly.
  const completeStores = stores.filter((s) => s.complete);
  const winner =
    completeStores.length === 0
      ? null
      : completeStores.reduce((best, s) => (s.total < best.total ? s : best));

  const picks: BestPick[] = comparable.map(({ item, product }) => {
    const cheapest = findCheapest(product.prices)!; // safe: we checked above
    return {
      itemId: item.id,
      name: `${label(product)}`,
      quantity: item.quantity,
      store: cheapest.store,
      unitPrice: cheapest.amount,
      lineTotal: round2(cheapest.amount * item.quantity),
    };
  });

  const mixedTotal =
    picks.length === 0 ? null : round2(picks.reduce((sum, p) => sum + p.lineTotal, 0));

  const savings =
    winner && mixedTotal !== null ? Math.max(0, round2(winner.total - mixedTotal)) : null;

  return {
    stores,
    winner,
    picks,
    mixedTotal,
    savings,
    comparableCount: comparable.length,
    excluded,
  };
}