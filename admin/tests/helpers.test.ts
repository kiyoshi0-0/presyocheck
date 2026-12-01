import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// The helpers file imports the Supabase connection, which needs a browser. These tests only
// check pure logic, so the connection is replaced with an empty stand-in.
vi.mock('../src/lib/supabase', () => ({ supabase: {} }));

import {
  ageInDays,
  ageLabel,
  collapse,
  formatPeso,
  friendlyError,
  localDateString,
  observedIso,
  parsePeso,
  productKey,
  slugify,
  storeName,
} from '../src/lib/helpers';

describe('parsePeso (administrator prices)', () => {
  it('reads plain, decimal, and formatted amounts', () => {
    expect(parsePeso('45')).toBe(45);
    expect(parsePeso('45.5')).toBe(45.5);
    expect(parsePeso('₱1,234.50')).toBe(1234.5);
  });

  it('rejects zero, negatives, text, and more than two decimals', () => {
    expect(parsePeso('0')).toBeNull();
    expect(parsePeso('-5')).toBeNull();
    expect(parsePeso('abc')).toBeNull();
    expect(parsePeso('')).toBeNull();
    expect(parsePeso('12.345')).toBeNull();
  });

  it('allows up to 10,000 and no more', () => {
    expect(parsePeso('10000')).toBe(10000);
    expect(parsePeso('10000.01')).toBeNull();
  });
});

describe('productKey (duplicate detection)', () => {
  it('ignores capital letters and extra spaces', () => {
    expect(productKey('Sample  Milk', 'sample brand', '1 L')).toBe(
      productKey(' SAMPLE MILK ', 'Sample Brand', '1 l'),
    );
  });

  it('treats different sizes as different products', () => {
    expect(productKey('Milk', 'Brand', '1 L')).not.toBe(productKey('Milk', 'Brand', '500 ml'));
  });
});

describe('text helpers', () => {
  it('collapse trims and squeezes spaces', () => {
    expect(collapse('  a   b  ')).toBe('a b');
  });

  it('slugify makes safe file names', () => {
    expect(slugify('Sample Milk, 1 L')).toBe('sample-milk-1-l');
    expect(slugify('Café Crème')).toBe('cafe-creme');
    expect(slugify('---')).toBe('');
  });

  it('formatPeso shows two decimals', () => {
    expect(formatPeso(5)).toBe('₱5.00');
  });

  it('storeName translates store ids and passes unknown ones through', () => {
    expect(storeName('seven_eleven')).toBe('7-Eleven');
    expect(storeName('dali')).toBe('DALI');
    expect(storeName('somewhere')).toBe('somewhere');
  });
});

describe('dates', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 2, 10, 30, 0)); // 2 Dec 2026, 10:30 am
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('localDateString formats as YYYY-MM-DD', () => {
    expect(localDateString(new Date(2026, 11, 2))).toBe('2026-12-02');
    expect(localDateString()).toBe('2026-12-02');
  });

  it('observedIso: today means right now', () => {
    expect(observedIso('2026-12-02')).toBe(new Date(2026, 11, 2, 10, 30, 0).toISOString());
  });

  it('observedIso: an earlier day means midday on that day', () => {
    const iso = observedIso('2026-12-01');
    expect(iso).not.toBeNull();
    const date = new Date(iso!);
    expect(localDateString(date)).toBe('2026-12-01');
    expect(date.getHours()).toBe(12);
  });

  it('observedIso: rejects future dates, impossible dates, and wrong formats', () => {
    expect(observedIso('2026-12-03')).toBeNull();
    expect(observedIso('2099-01-01')).toBeNull();
    expect(observedIso('2026-02-31')).toBeNull();
    expect(observedIso('2026-1-5')).toBeNull();
    expect(observedIso('abc')).toBeNull();
    expect(observedIso('')).toBeNull();
  });

  it('ageInDays and ageLabel count whole days', () => {
    const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString();
    expect(ageInDays(daysAgo(0))).toBe(0);
    expect(ageInDays(daysAgo(3))).toBe(3);
    expect(ageInDays(new Date(Date.now() + 86_400_000).toISOString())).toBe(0); // never negative
    expect(ageLabel(daysAgo(0))).toBe('today');
    expect(ageLabel(daysAgo(1))).toBe('1 day ago');
    expect(ageLabel(daysAgo(3))).toBe('3 days ago');
  });
});

describe('friendlyError', () => {
  it('explains permission errors', () => {
    expect(friendlyError({ code: '42501' })).toMatch(/permission/i);
  });

  it('explains duplicates and invalid values', () => {
    expect(friendlyError({ code: '23505' })).toMatch(/already exists/i);
    expect(friendlyError({ code: '23514' })).toMatch(/not allowed/i);
  });

  it('explains connection problems', () => {
    expect(friendlyError({ message: 'Failed to fetch' })).toMatch(/connect/i);
  });

  it('shows our own database messages as they are', () => {
    expect(friendlyError({ code: 'P0001', message: 'That submission was not found.' })).toBe(
      'That submission was not found.',
    );
  });

  it('has a fallback for missing errors', () => {
    expect(friendlyError(null)).toBe('Something went wrong.');
  });
});