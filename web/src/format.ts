import type { ActivityType } from './types';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const wholeDollars = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});
const dollarsAndCents = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

// 4500000 -> '$45,000', 4500050 -> '$45,000.50'
export function formatMoney(cents: number): string {
  return (cents % 100 === 0 ? wholeDollars : dollarsAndCents).format(cents / 100);
}

// Accepts a timestamp or a YYYY-MM-DD date and always shows the UTC day: '27 Nov 2026'.
// A missing date is shown as a dash.
export function formatDate(iso: string | null): string {
  if (!iso) return '—';
  const date = new Date(iso);
  return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

// '2026-09' -> 'Sep 2026'
export function formatMonth(month: string): string {
  const [year, monthNumber] = month.split('-');
  return `${MONTHS[Number(monthNumber) - 1]} ${year}`;
}

export function formatDealCount(count: number): string {
  return count === 1 ? '1 deal' : `${count} deals`;
}

// Turns what was typed into a money field into cents: '1250' -> 125000, '1,250.50' -> 125050.
// Returns null when the text is not an amount. Works on the digits so that nothing is rounded.
export function dollarsToCents(text: string): number | null {
  const match = /^(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d{1,2}))?$/.exec(text.trim());
  if (!match) return null;
  const dollars = Number(match[1].replaceAll(',', ''));
  const cents = Number((match[2] ?? '').padEnd(2, '0'));
  return dollars * 100 + cents;
}

// The text for a money field: 125000 -> '1250', 125050 -> '1250.50'
export function dollarsFromCents(cents: number): string {
  const rest = cents % 100;
  const dollars = (cents - rest) / 100;
  return rest === 0 ? String(dollars) : `${dollars}.${String(rest).padStart(2, '0')}`;
}

export const ACTIVITY_LABELS: Record<ActivityType, string> = {
  note: 'Note',
  call: 'Call',
  email: 'Email',
  meeting: 'Meeting',
};
