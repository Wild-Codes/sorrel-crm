import { describe, expect, it } from 'vitest';
import { firstDayOfMonth, lastDayOfMonth } from '../src/time';

describe('firstDayOfMonth', () => {
  it('returns the first day as YYYY-MM-DD', () => {
    expect(firstDayOfMonth(2026, 1)).toBe('2026-01-01');
    expect(firstDayOfMonth(2026, 12)).toBe('2026-12-01');
  });
});

describe('lastDayOfMonth', () => {
  it('knows the 30-day and 31-day months', () => {
    expect(lastDayOfMonth(2026, 1)).toBe('2026-01-31');
    expect(lastDayOfMonth(2026, 4)).toBe('2026-04-30');
    expect(lastDayOfMonth(2026, 9)).toBe('2026-09-30');
    expect(lastDayOfMonth(2026, 12)).toBe('2026-12-31');
  });

  it('handles February in common and leap years', () => {
    expect(lastDayOfMonth(2026, 2)).toBe('2026-02-28');
    expect(lastDayOfMonth(2028, 2)).toBe('2028-02-29');
  });
});
