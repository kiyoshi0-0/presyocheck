import { describe, expect, it } from 'vitest';
import { differencesFromCheapest, findCheapest, formatPeso, priceGap } from '../src/lib/pricing';
import { threePrices } from './helpers';

describe('findCheapest', () => {
  it('returns the store with the lowest price', () => {
    const cheapest = findCheapest(threePrices(90, 95, 105));
    expect(cheapest?.store).toBe('dali');
    expect(cheapest?.amount).toBe(90);
  });

  it('works when the cheapest store is not the first one', () => {
    expect(findCheapest(threePrices(95, 90, 105))?.store).toBe('alfamart');
    expect(findCheapest(threePrices(95, 105, 90))?.store).toBe('sevenEleven');
  });

  it('ignores missing prices and never treats them as zero', () => {
    const cheapest = findCheapest(threePrices(null, 95, 105));
    expect(cheapest?.store).toBe('alfamart');
    expect(cheapest?.amount).toBe(95);
  });

  it('returns null when no store has a price', () => {
    expect(findCheapest(threePrices(null, null, null))).toBeNull();
  });

  it('keeps the first store when two are tied', () => {
    expect(findCheapest(threePrices(90, 90, 105))?.store).toBe('dali');
  });

  it('works with a single price', () => {
    expect(findCheapest(threePrices(null, null, 40))?.store).toBe('sevenEleven');
  });
});

describe('priceGap', () => {
  it('is the difference between the highest and lowest price', () => {
    expect(priceGap(threePrices(90, 95, 105))).toBe(15);
  });

  it('ignores missing prices', () => {
    expect(priceGap(threePrices(90, null, 105))).toBe(15);
  });

  it('is null when fewer than two prices exist (nothing to compare)', () => {
    expect(priceGap(threePrices(90, null, null))).toBeNull();
    expect(priceGap(threePrices(null, null, null))).toBeNull();
  });

  it('is zero when all prices are equal', () => {
    expect(priceGap(threePrices(50, 50, 50))).toBe(0);
  });
});

describe('differencesFromCheapest', () => {
  it('lists how much more each other store costs', () => {
    expect(differencesFromCheapest(threePrices(90, 95, 105))).toEqual([
      { store: 'alfamart', difference: 5 },
      { store: 'sevenEleven', difference: 15 },
    ]);
  });

  it('leaves out stores without a price', () => {
    expect(differencesFromCheapest(threePrices(null, 95, 105))).toEqual([
      { store: 'sevenEleven', difference: 10 },
    ]);
  });

  it('is empty when nothing can be compared', () => {
    expect(differencesFromCheapest(threePrices(null, null, null))).toEqual([]);
    expect(differencesFromCheapest(threePrices(40, null, null))).toEqual([]);
  });

  it('reports a zero difference for a tie', () => {
    expect(differencesFromCheapest(threePrices(90, 90, 100))).toEqual([
      { store: 'alfamart', difference: 0 },
      { store: 'sevenEleven', difference: 10 },
    ]);
  });
});

describe('formatPeso', () => {
  it('always shows two decimals with the peso sign', () => {
    expect(formatPeso(5)).toBe('₱5.00');
    expect(formatPeso(1234.5)).toBe('₱1234.50');
    expect(formatPeso(0)).toBe('₱0.00');
  });

  it('rounds floating-point noise', () => {
    expect(formatPeso(0.1 + 0.2)).toBe('₱0.30');
  });
});