import { describe, expect, it } from 'vitest';
import { estimateFor, parsePeso, summarizeShopping } from '../src/lib/shopping';
import { item, lookup, product, threePrices } from './helpers';

const milk = product('p-milk', 'Milk', '1 L', threePrices(90, 95, 105));
const water = product('p-water', 'Water', '500 ml', threePrices(18, 20, 25));
const noodles = product('p-noodles', 'Noodles', '60 g', threePrices(12, 14, null));
const catalog = lookup([milk, water, noodles]);

describe('parsePeso', () => {
  it('reads plain and decimal amounts', () => {
    expect(parsePeso('45')).toBe(45);
    expect(parsePeso('45.5')).toBe(45.5);
    expect(parsePeso('45.50')).toBe(45.5);
  });

  it('ignores the peso sign, commas, and spaces', () => {
    expect(parsePeso('₱1,234.50')).toBe(1234.5);
    expect(parsePeso('  12  ')).toBe(12);
  });

  it('rejects text, empty input, and negative numbers', () => {
    expect(parsePeso('')).toBeNull();
    expect(parsePeso('abc')).toBeNull();
    expect(parsePeso('-5')).toBeNull();
    expect(parsePeso('1e3')).toBeNull();
    expect(parsePeso('12.')).toBeNull();
  });

  it('rejects more than two decimals', () => {
    expect(parsePeso('12.345')).toBeNull();
  });

  it('accepts zero but not amounts above the limit', () => {
    expect(parsePeso('0')).toBe(0);
    expect(parsePeso('100000')).toBe(100000);
    expect(parsePeso('100001')).toBeNull();
  });
});

describe('estimateFor', () => {
  it('multiplies the store price by the quantity', () => {
    expect(estimateFor(item('1', 'p-milk', 2), 'alfamart', catalog)).toEqual({
      amount: 190,
      status: 'verified',
    });
  });

  it('has no estimate when the store has no price for the product', () => {
    expect(estimateFor(item('1', 'p-noodles'), 'sevenEleven', catalog).amount).toBeNull();
  });

  it('has no estimate for custom items', () => {
    expect(estimateFor(item('1', null), 'dali', catalog)).toEqual({ amount: null, status: null });
  });

  it('has no estimate when no store is chosen', () => {
    expect(estimateFor(item('1', 'p-milk'), null, catalog).amount).toBeNull();
  });

  it('has no estimate for a product that is no longer in the catalog', () => {
    expect(estimateFor(item('1', 'p-gone'), 'dali', catalog).amount).toBeNull();
  });
});

describe('summarizeShopping', () => {
  it('splits the list into bought and remaining, and compares estimate with actual', () => {
    const items = [
      item('1', 'p-milk', 2, { purchased: true, actualPrice: 185 }),
      item('2', 'p-water', 1),
      item('3', null, 1, { customName: 'Eggs' }),
    ];
    const s = summarizeShopping(items, 'dali', catalog);
    expect(s.totalCount).toBe(3);
    expect(s.purchasedCount).toBe(1);
    expect(s.remainingCount).toBe(2);
    expect(s.remainingEstimate).toBe(18); // the water
    expect(s.remainingUnpriced).toBe(1); // the eggs have no estimate
    expect(s.spent).toBe(185);
    expect(s.spentCount).toBe(1);
    expect(s.comparedCount).toBe(1);
    expect(s.comparedEstimate).toBe(180);
    expect(s.comparedActual).toBe(185);
    expect(s.difference).toBe(5); // 5 pesos over the estimate
  });

  it('reports a negative difference when you paid less than estimated', () => {
    const s = summarizeShopping(
      [item('1', 'p-milk', 2, { purchased: true, actualPrice: 170 })],
      'dali',
      catalog,
    );
    expect(s.difference).toBe(-10);
  });

  it('does not compare items that are bought but have no price entered', () => {
    const s = summarizeShopping([item('1', 'p-milk', 1, { purchased: true })], 'dali', catalog);
    expect(s.purchasedCount).toBe(1);
    expect(s.spentCount).toBe(0);
    expect(s.spent).toBe(0);
    expect(s.comparedCount).toBe(0);
    expect(s.difference).toBeNull();
  });

  it('counts the spending on a custom item, but cannot compare it', () => {
    const s = summarizeShopping(
      [item('1', null, 1, { purchased: true, actualPrice: 30 })],
      'dali',
      catalog,
    );
    expect(s.spent).toBe(30);
    expect(s.spentCount).toBe(1);
    expect(s.comparedCount).toBe(0);
    expect(s.difference).toBeNull();
  });

  it('has no estimates when no store is chosen', () => {
    const s = summarizeShopping([item('1', 'p-milk'), item('2', 'p-water')], null, catalog);
    expect(s.remainingEstimate).toBe(0);
    expect(s.remainingUnpriced).toBe(2);
  });

  it('handles an empty list', () => {
    const s = summarizeShopping([], 'dali', catalog);
    expect(s.totalCount).toBe(0);
    expect(s.remainingCount).toBe(0);
    expect(s.difference).toBeNull();
  });

  it('ignores the estimate of an item that is already bought when adding up what is left', () => {
    const s = summarizeShopping(
      [item('1', 'p-milk', 1, { purchased: true, actualPrice: 90 }), item('2', 'p-water')],
      'dali',
      catalog,
    );
    expect(s.remainingEstimate).toBe(18);
  });
});