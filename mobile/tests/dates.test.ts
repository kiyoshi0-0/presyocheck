import { describe, expect, it } from 'vitest';
import { daysAgoLabel } from '../src/lib/dates';

const now = new Date(2026, 11, 2, 15, 0).getTime(); // 2 Dec 2026, 3 pm

describe('daysAgoLabel', () => {
  it('says "today" for anything earlier the same day', () => {
    expect(daysAgoLabel(new Date(2026, 11, 2, 8, 0).getTime(), now)).toBe('today');
    expect(daysAgoLabel(now, now)).toBe('today');
  });

  it('counts calendar days, not hours', () => {
    expect(daysAgoLabel(new Date(2026, 11, 1, 23, 0).getTime(), now)).toBe('yesterday');
    expect(daysAgoLabel(new Date(2026, 10, 29, 12, 0).getTime(), now)).toBe('3 days ago');
  });

  it('never shows a negative number for a time in the future', () => {
    expect(daysAgoLabel(new Date(2026, 11, 5, 12, 0).getTime(), now)).toBe('today');
  });
});