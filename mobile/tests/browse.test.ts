import { describe, expect, it } from 'vitest';
import {
  browseProducts,
  countActive,
  DEFAULT_FILTERS,
  DEFAULT_SORT,
  type BrowseFilters,
  type SortKey,
} from '../src/lib/browse';
import { filterProducts } from '../src/lib/search';
import type { Product } from '../src/lib/pricing';
import { price, product, threePrices } from './helpers';

const milk1 = product('milk1', 'Milk', '1 L', threePrices(90, 95, 105), {
  categoryId: 'dairy',
  updatedAt: 3,
});
const milk500 = product('milk500', 'Milk', '500 ml', threePrices(48, 50, 55), {
  categoryId: 'dairy',
  updatedAt: 2,
});
const noodles = product(
  'noodles',
  'Noodles',
  '60 g',
  [price('dali', 12), price('alfamart', 14, 'outdated'), price('sevenEleven', null)],
  { categoryId: 'noodles', updatedAt: 1 },
);
const rice = product('rice', 'Rice', '1 kg', threePrices(52, null, null), { categoryId: 'rice' });
const ghost = product('ghost', 'Ghost', '1 pc', threePrices(null, null, null), {
  categoryId: 'other',
});
const all = [milk1, milk500, noodles, rice, ghost];

const ids = (list: Product[]) => list.map((p) => p.id);

function browse(
  options: Partial<{ query: string; categoryId: string; sort: SortKey; filters: Partial<BrowseFilters> }> = {},
) {
  return browseProducts(all, {
    query: options.query ?? '',
    categoryId: options.categoryId ?? 'all',
    sort: options.sort ?? DEFAULT_SORT,
    filters: { ...DEFAULT_FILTERS, ...options.filters },
  });
}

describe('filterProducts (search and category)', () => {
  it('matches every word anywhere in the name, brand, or size', () => {
    expect(ids(filterProducts(all, 'milk', 'all'))).toEqual(['milk1', 'milk500']);
    expect(ids(filterProducts(all, 'milk 1', 'all'))).toEqual(['milk1']);
    expect(ids(filterProducts(all, 'milk 500', 'all'))).toEqual(['milk500']);
  });

  it('ignores capital letters and extra spaces', () => {
    expect(ids(filterProducts(all, '  MILK  ', 'all'))).toEqual(['milk1', 'milk500']);
  });

  it('returns everything for an empty search', () => {
    expect(filterProducts(all, '', 'all')).toHaveLength(5);
    expect(filterProducts(all, '   ', 'all')).toHaveLength(5);
  });

  it('returns nothing when nothing matches', () => {
    expect(filterProducts(all, 'xyz', 'all')).toEqual([]);
  });

  it('filters by category, alone or together with a search', () => {
    expect(ids(filterProducts(all, '', 'dairy'))).toEqual(['milk1', 'milk500']);
    expect(ids(filterProducts(all, '', 'rice'))).toEqual(['rice']);
    expect(filterProducts(all, 'milk', 'noodles')).toEqual([]);
  });

  it('finds products by brand', () => {
    expect(filterProducts(all, 'brand', 'all')).toHaveLength(5);
  });
});

describe('browseProducts: sorting', () => {
  it('sorts by name, then by size as a number (1 L before 500 ml)', () => {
    expect(ids(browse())).toEqual(['ghost', 'milk1', 'milk500', 'noodles', 'rice']);
  });

  it('sorts by lowest price, with products that have no price last (never as zero)', () => {
    expect(ids(browse({ sort: 'cheapest' }))).toEqual([
      'noodles', // 12
      'milk500', // 48
      'rice', // 52
      'milk1', // 90
      'ghost', // no price
    ]);
  });

  it('sorts by biggest savings, with uncomparable products last', () => {
    expect(ids(browse({ sort: 'savings' }))).toEqual([
      'milk1', // 15
      'milk500', // 7
      'noodles', // 2
      'ghost', // nothing to compare
      'rice', // only one price
    ]);
  });

  it('sorts by most recently updated, with undated products last', () => {
    expect(ids(browse({ sort: 'updated' }))).toEqual(['milk1', 'milk500', 'noodles', 'ghost', 'rice']);
  });
});

describe('browseProducts: filters', () => {
  it('keeps only products a chosen store has a price for', () => {
    expect(ids(browse({ filters: { store: 'dali' } }))).toEqual(['milk1', 'milk500', 'noodles', 'rice']);
    expect(ids(browse({ filters: { store: 'alfamart' } }))).toEqual(['milk1', 'milk500', 'noodles']);
    expect(ids(browse({ filters: { store: 'sevenEleven' } }))).toEqual(['milk1', 'milk500']);
  });

  it('sorts by the chosen store price when a store filter is on', () => {
    expect(ids(browse({ sort: 'cheapest', filters: { store: 'alfamart' } }))).toEqual([
      'noodles', // 14
      'milk500', // 50
      'milk1', // 95
    ]);
  });

  it('keeps only products priced at all three stores', () => {
    expect(ids(browse({ filters: { allStores: true } }))).toEqual(['milk1', 'milk500']);
  });

  it('hides products with any outdated price', () => {
    expect(ids(browse({ filters: { hideOutdated: true } }))).toEqual(['ghost', 'milk1', 'milk500', 'rice']);
  });

  it('combines filters, search, and category', () => {
    expect(ids(browse({ query: 'milk', filters: { allStores: true, hideOutdated: true } }))).toEqual([
      'milk1',
      'milk500',
    ]);
    expect(browse({ categoryId: 'noodles', filters: { allStores: true } })).toEqual([]);
  });

  it('does not change the original list', () => {
    const before = ids(all);
    browse({ sort: 'cheapest' });
    expect(ids(all)).toEqual(before);
  });
});

describe('countActive', () => {
  it('counts nothing for the default choices', () => {
    expect(countActive(DEFAULT_SORT, DEFAULT_FILTERS)).toBe(0);
  });

  it('counts each non-default choice', () => {
    expect(countActive('cheapest', DEFAULT_FILTERS)).toBe(1);
    expect(
      countActive('cheapest', { store: 'dali', allStores: true, hideOutdated: true }),
    ).toBe(4);
  });
});