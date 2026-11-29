// src/lib/shopping.ts
// Calculations for shopping mode. Pure logic: no screens, no database.
// Note: GroceryItem.actualPrice is the TOTAL paid for that line (price x quantity).

import type { PriceStatus } from '../components/ui/status-badge';
import type { GroceryItem } from '../context/grocery-context';
import type { Product, StoreId } from './pricing';

type ProductLookup = (id: string) => Product | undefined;

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

// Turns what the user typed ("45", "45.5", "₱1,234.50") into a number.
// Returns null when the text isn't a valid peso amount.
export function parsePeso(text: string): number | null {
  const cleaned = text.replace(/[₱,\s]/g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const value = Number(cleaned);
  if (value > 100000) return null;
  return value;
}

// The estimated cost of one list line at one store (unit price x quantity).
// amount is null when there is no estimate: custom item, no store chosen, or no price recorded.
export function estimateFor(
  item: GroceryItem,
  store: StoreId | null,
  getProduct: ProductLookup,
): { amount: number | null; status: PriceStatus | null } {
  if (!store || !item.productId) return { amount: null, status: null };
  const product = getProduct(item.productId);
  const price = product?.prices.find((p) => p.store === store);
  if (!price || price.amount === null) return { amount: null, status: price?.status ?? null };
  return { amount: round2(price.amount * item.quantity), status: price.status };
}

export type ShoppingSummary = {
  totalCount: number;
  purchasedCount: number;
  remainingCount: number;
  remainingEstimate: number; // estimate for items not yet bought (priced items only)
  remainingUnpriced: number; // remaining items with no estimate
  spent: number; // sum of the actual prices entered for purchased items
  spentCount: number; // purchased items that have an actual price entered
  comparedCount: number; // purchased items that have BOTH an estimate and an actual price
  comparedEstimate: number;
  comparedActual: number;
  difference: number | null; // actual minus estimate (positive = over estimate)
};

export function summarizeShopping(
  items: GroceryItem[],
  store: StoreId | null,
  getProduct: ProductLookup,
): ShoppingSummary {
  let purchasedCount = 0;
  let remainingEstimate = 0;
  let remainingUnpriced = 0;
  let spent = 0;
  let spentCount = 0;
  let comparedCount = 0;
  let comparedEstimate = 0;
  let comparedActual = 0;

  for (const item of items) {
    const estimate = estimateFor(item, store, getProduct).amount;

    if (!item.purchased) {
      if (estimate === null) remainingUnpriced += 1;
      else remainingEstimate += estimate;
      continue;
    }

    purchasedCount += 1;
    if (item.actualPrice !== null) {
      spent += item.actualPrice;
      spentCount += 1;
      if (estimate !== null) {
        comparedCount += 1;
        comparedEstimate += estimate;
        comparedActual += item.actualPrice;
      }
    }
  }

  return {
    totalCount: items.length,
    purchasedCount,
    remainingCount: items.length - purchasedCount,
    remainingEstimate: round2(remainingEstimate),
    remainingUnpriced,
    spent: round2(spent),
    spentCount,
    comparedCount,
    comparedEstimate: round2(comparedEstimate),
    comparedActual: round2(comparedActual),
    difference: comparedCount > 0 ? round2(comparedActual - comparedEstimate) : null,
  };
}