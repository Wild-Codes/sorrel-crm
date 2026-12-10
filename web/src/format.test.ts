import { describe, expect, it } from 'vitest';
import { dollarsFromCents, dollarsToCents, formatDate, formatMoney, formatMonth } from './format';

describe('formatMoney and dollarsFromCents', () => {
  it('show cents only when the amount is not a whole number of dollars', () => {
    expect(formatMoney(4_500_000)).toBe('$45,000');
    expect(formatMoney(4_500_050)).toBe('$45,000.50');
    expect([125_000, 125_050, 5].map(dollarsFromCents)).toEqual(['1250', '1250.50', '0.05']);
  });
});

describe('formatDate and formatMonth', () => {
  it('show UTC days, short month names and a dash for a missing date', () => {
    expect(formatDate('2026-11-27T16:30:00.000Z')).toBe('27 Nov 2026');
    expect(formatDate('2026-12-01T00:15:00.000Z')).toBe('1 Dec 2026');
    expect(formatDate('2027-01-29')).toBe('29 Jan 2027');
    expect(formatDate(null)).toBe('—');
    expect(formatMonth('2026-09')).toBe('Sep 2026');
  });
});

describe('dollarsToCents', () => {
  it('reads plain and comma-grouped amounts without rounding errors', () => {
    expect(dollarsToCents('1250')).toBe(125_000);
    expect(dollarsToCents('1,250.50')).toBe(125_050);
    expect(dollarsToCents('19.99')).toBe(1999);
  });

  it('returns null for text that is not an amount', () => {
    const invalid = ['', 'twelve', '-5', '1.999', '12,50'];
    expect(invalid.map(dollarsToCents)).toEqual([null, null, null, null, null]);
  });
});
