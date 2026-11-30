// src/lib/browse.ts
// Searching, filtering, and sorting the product list. Pure logic: no screens involved.

import { findCheapest, priceGap, type Product, type StoreId } from './pricing';
import { filterProducts } from './search';

export type SortKey = 'name' | 'cheapest' | 'savings' | 'updated';
export const SORT_OPTIONS: SortKey[] = ['name', 'cheapest', 'savings', 'updated'];

export const sortLabels: Record<SortKey, string> = {
  name: 'Name (A to Z)',
  cheapest: 'Lowest price',
  savings: 'Biggest savings',
  updated: 'Recently updated',
};

export type BrowseFilters = {
  store: StoreId | 'any'; // only products this store has a price for
  allStores: boolean; // only products priced at all three stores
  hideOutdated: boolean; // hide products that have any outdated price
};

export const DEFAULT_SORT: SortKey = 'name';
export const DEFAULT_FILTERS: BrowseFilters = { store: 'any', allStores: false, hideOutdated: false };

// How many non-default choices are active (shown on the Sort & filter button).
export function countActive(sort: SortKey, filters: BrowseFilters): number {
  return (
    (sort !== DEFAULT_SORT ? 1 : 0) +
    (filters.store !== 'any' ? 1 : 0) +
    (filters.allStores ? 1 : 0) +
    (filters.hideOutdated ? 1 : 0)
  );
}

// A missing value always sorts last, in either direction. A missing price is never 0.
function compareNullable(a: number | null, b: number | null, direction: 'asc' | 'desc'): number {
  if (a === null && b === null) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  return direction === 'asc' ? a - b : b - a;
}

function byName(a: Product, b: Product): number {
  return (
    a.name.localeCompare(b.name) || a.size.localeCompare(b.size, undefined, { numeric: true })
  );
}

export function browseProducts(
  products: Product[],
  options: { query: string; categoryId: string; sort: SortKey; filters: BrowseFilters },
): Product[] {
  const { query, categoryId, sort, filters } = options;

  let list = filterProducts(products, query, categoryId);

  if (filters.store !== 'any') {
    const store = filters.store;
    list = list.filter((p) => p.prices.some((x) => x.store === store && x.amount !== null));
  }
  if (filters.allStores) {
    list = list.filter((p) => p.prices.every((x) => x.amount !== null));
  }
  if (filters.hideOutdated) {
    list = list.filter((p) => !p.prices.some((x) => x.status === 'outdated'));
  }

  // The price used for "lowest price": the chosen store's price, or the cheapest overall.
  const priceOf = (p: Product): number | null => {
    if (filters.store !== 'any') {
      return p.prices.find((x) => x.store === filters.store)?.amount ?? null;
    }
    return findCheapest(p.prices)?.amount ?? null;
  };

  const sorted = [...list];
  sorted.sort((a, b) => {
    let result = 0;
    if (sort === 'cheapest') result = compareNullable(priceOf(a), priceOf(b), 'asc');
    else if (sort === 'savings') result = compareNullable(priceGap(a.prices), priceGap(b.prices), 'desc');
    else if (sort === 'updated') result = compareNullable(a.updatedAt, b.updatedAt, 'desc');
    return result !== 0 ? result : byName(a, b);
  });
  return sorted;
}