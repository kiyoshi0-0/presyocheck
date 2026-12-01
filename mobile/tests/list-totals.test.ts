import { describe, expect, it } from 'vitest';
import { summarizeList, type ListSummary } from '../src/lib/list-totals';
import type { StoreId } from '../src/lib/pricing';
import { item, lookup, price, product, threePrices } from './helpers';

const milk = product('p-milk', 'Milk', '1 L', threePrices(90, 95, 105));
const water = product('p-water', 'Water', '500 ml', threePrices(18, 20, 25));
const chips = product('p-chips', 'Chips', '60 g', threePrices(25, 22, 30));
const noodles = product('p-noodles', 'Noodles', '60 g', threePrices(12, 14, null));
const rice = product('p-rice', 'Rice', '1 kg', threePrices(52, null, null));
const ghost = product('p-ghost', 'Ghost', '1 pc', threePrices(null, null, null));
const catalog = lookup([milk, water, chips, noodles, rice, ghost]);

function store(summary: ListSummary, id: StoreId) {
  return summary.stores.find((s) => s.store === id)!;
}

describe('summarizeList: totals', () => {
  it('adds up each store using price x quantity', () => {
    const result = summarizeList([item('1', 'p-milk', 2), item('2', 'p-water', 1)], catalog);
    expect(store(result, 'dali').total).toBe(198); // 90*2 + 18
    expect(store(result, 'alfamart').total).toBe(210); // 95*2 + 20
    expect(store(result, 'sevenEleven').total).toBe(235); // 105*2 + 25
  });

  it('names the store with the lowest total as the winner', () => {
    const result = summarizeList([item('1', 'p-milk', 2), item('2', 'p-water', 1)], catalog);
    expect(result.winner?.store).toBe('dali');
    expect(result.winner?.total).toBe(198);
    expect(result.comparableCount).toBe(2);
  });

  it('multiplies by the quantity', () => {
    const result = summarizeList([item('1', 'p-milk', 3)], catalog);
    expect(store(result, 'dali').total).toBe(270);
  });

  it('rounds to whole centavos', () => {
    const tenCents = product('p-a', 'A', '1', threePrices(0.1, 0.1, 0.1));
    const twentyCents = product('p-b', 'B', '1', threePrices(0.2, 0.2, 0.2));
    const result = summarizeList(
      [item('1', 'p-a'), item('2', 'p-b')],
      lookup([tenCents, twentyCents]),
    );
    expect(store(result, 'dali').total).toBe(0.3);
  });

  it('lists the stores in a fixed order', () => {
    const result = summarizeList([item('1', 'p-milk')], catalog);
    expect(result.stores.map((s) => s.store)).toEqual(['dali', 'alfamart', 'sevenEleven']);
  });
});

describe('summarizeList: savings from splitting the shop', () => {
  it('finds the cheapest store for each item', () => {
    const result = summarizeList([item('1', 'p-milk'), item('2', 'p-chips')], catalog);
    expect(result.picks.map((p) => [p.name, p.store, p.unitPrice])).toEqual([
      ['Milk 1 L', 'dali', 90],
      ['Chips 60 g', 'alfamart', 22],
    ]);
  });

  it('computes the savings against the best single store', () => {
    const result = summarizeList([item('1', 'p-milk'), item('2', 'p-chips')], catalog);
    expect(result.winner?.total).toBe(115); // all at DALI: 90 + 25
    expect(result.mixedTotal).toBe(112); // milk at DALI, chips at Alfamart
    expect(result.savings).toBe(3);
  });

  it('reports zero savings when one store is cheapest for everything', () => {
    const result = summarizeList([item('1', 'p-milk', 2), item('2', 'p-water')], catalog);
    expect(result.mixedTotal).toBe(198);
    expect(result.savings).toBe(0);
  });
});

describe('summarizeList: missing prices', () => {
  it('marks a store without a price for some item as partial', () => {
    const result = summarizeList([item('1', 'p-milk'), item('2', 'p-noodles')], catalog);
    const seven = store(result, 'sevenEleven');
    expect(seven.complete).toBe(false);
    expect(seven.missingNames).toEqual(['Noodles 60 g']);
    expect(seven.pricedCount).toBe(1);
    expect(seven.total).toBe(105); // only the milk is counted, and the noodles are NOT counted as 0
    expect(store(result, 'dali').complete).toBe(true);
  });

  it('never lets a partial store win, even when its partial total is the lowest', () => {
    const a = product('p-a', 'A', '1 pc', threePrices(1, 10, 10));
    const b = product('p-b', 'B', '1 pc', threePrices(null, 5, 5));
    const result = summarizeList([item('1', 'p-a'), item('2', 'p-b')], lookup([a, b]));
    expect(store(result, 'dali').total).toBe(1); // the lowest number, but it is incomplete
    expect(store(result, 'dali').complete).toBe(false);
    expect(result.winner?.store).toBe('alfamart');
    expect(result.winner?.total).toBe(15);
  });

  it('has no winner when every store is missing something', () => {
    const onlyDali = product('p-1', 'One', '1', threePrices(10, null, null));
    const onlyAlfamart = product('p-2', 'Two', '1', threePrices(null, 10, null));
    const onlySeven = product('p-3', 'Three', '1', threePrices(null, null, 10));
    const result = summarizeList(
      [item('1', 'p-1'), item('2', 'p-2'), item('3', 'p-3')],
      lookup([onlyDali, onlyAlfamart, onlySeven]),
    );
    expect(result.winner).toBeNull();
    expect(result.savings).toBeNull();
    expect(result.mixedTotal).toBe(30);
    expect(result.stores.every((s) => !s.complete)).toBe(true);
  });

  it('lists every missing product for a store', () => {
    const result = summarizeList([item('1', 'p-rice'), item('2', 'p-noodles')], catalog);
    expect(store(result, 'alfamart').missingNames).toEqual(['Rice 1 kg']);
    expect(store(result, 'sevenEleven').missingNames).toEqual(['Rice 1 kg', 'Noodles 60 g']);
  });
});

describe('summarizeList: items that cannot be compared', () => {
  it('leaves out custom items, products with no prices, and removed products', () => {
    const result = summarizeList(
      [
        item('1', 'p-milk'),
        item('2', null, 1, { customName: 'Eggs' }),
        item('3', 'p-ghost'),
        item('4', 'p-gone'),
      ],
      catalog,
    );
    expect(result.comparableCount).toBe(1);
    expect(result.excluded).toEqual([
      { name: 'Eggs', reason: 'custom' },
      { name: 'Ghost 1 pc', reason: 'no_prices' },
      { name: 'Unavailable product', reason: 'unavailable' },
    ]);
    expect(store(result, 'dali').total).toBe(90); // the excluded items add nothing
  });

  it('handles an empty list without crashing', () => {
    const result = summarizeList([], catalog);
    expect(result.winner).toBeNull();
    expect(result.mixedTotal).toBeNull();
    expect(result.savings).toBeNull();
    expect(result.comparableCount).toBe(0);
    expect(result.excluded).toEqual([]);
    expect(result.stores.every((s) => s.total === 0 && !s.complete)).toBe(true);
  });

  it('handles a list with only custom items', () => {
    const result = summarizeList([item('1', null), item('2', null)], catalog);
    expect(result.comparableCount).toBe(0);
    expect(result.winner).toBeNull();
    expect(result.excluded).toHaveLength(2);
  });
});

describe('summarizeList: price warnings', () => {
  it('counts the outdated and unverified prices used in each total', () => {
    const mixed = product('p-x', 'X', '1 pc', [
      price('dali', 10, 'outdated'),
      price('alfamart', 10, 'user_submitted'),
      price('sevenEleven', 10),
    ]);
    const result = summarizeList([item('1', 'p-x', 2)], lookup([mixed]));
    expect(store(result, 'dali').outdatedCount).toBe(1);
    expect(store(result, 'alfamart').unverifiedCount).toBe(1);
    expect(store(result, 'sevenEleven').outdatedCount).toBe(0);
    expect(store(result, 'sevenEleven').unverifiedCount).toBe(0);
  });
});