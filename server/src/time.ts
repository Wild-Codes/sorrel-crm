// Date helpers. Months are 1-12 and everything is UTC.

export function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

export function firstDayOfMonth(year: number, month: number): string {
  return `${year}-${pad2(month)}-01`;
}

export function lastDayOfMonth(year: number, month: number): string {
  // Day 0 of the following month is the last day of this one.
  const day = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return `${year}-${pad2(month)}-${pad2(day)}`;
}
