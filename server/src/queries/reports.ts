import type { DatabaseSync } from 'node:sqlite';
import { firstDayOfMonth, lastDayOfMonth, pad2 } from '../time';
import type { MonthRevenue, ReportsOverview, RevenueReport } from '../types';
import { pipelineSummary } from './pipeline';

function sum(values: number[]): number {
  return values.reduce((total, value) => total + value, 0);
}

export function pipelineOverview(db: DatabaseSync): ReportsOverview {
  const stages = pipelineSummary(db);
  return {
    openDealCount: sum(stages.map((stage) => stage.dealCount)),
    openPipelineCents: sum(stages.map((stage) => stage.totalAmountCents)),
    weightedPipelineCents: sum(
      stages.map((stage) => Math.round((stage.totalAmountCents * stage.probability) / 100)),
    ),
  };
}

export function closedYears(db: DatabaseSync): number[] {
  const rows = db
    .prepare(
      `SELECT DISTINCT CAST(SUBSTR(closed_at, 1, 4) AS INTEGER) AS closed_year
       FROM deals
       WHERE closed_at IS NOT NULL
       ORDER BY closed_year DESC`,
    )
    .all() as { closed_year: number }[];
  return rows.map((row) => row.closed_year);
}

type MonthRow = { deals_won: number; revenue_cents: number };

export function revenueByMonth(db: DatabaseSync, year: number): MonthRevenue[] {
  const statement = db.prepare(
    `SELECT COUNT(*) AS deals_won, COALESCE(SUM(d.amount_cents), 0) AS revenue_cents
     FROM deals d
     JOIN stages s ON s.id = d.stage_id
     WHERE s.kind = 'won' AND d.closed_at >= ? AND d.closed_at <= ?`,
  );
  const months: MonthRevenue[] = [];
  for (let month = 1; month <= 12; month++) {
    const row = statement.get(
      firstDayOfMonth(year, month),
      lastDayOfMonth(year, month),
    ) as MonthRow;
    months.push({
      month: `${year}-${pad2(month)}`,
      dealsWon: row.deals_won,
      revenueCents: row.revenue_cents,
    });
  }
  return months;
}

export function revenueReport(
  db: DatabaseSync,
  requestedYear: number | undefined,
  currentYear: number,
): RevenueReport {
  const years = closedYears(db);
  const year = requestedYear ?? years.at(0) ?? currentYear;
  const months = revenueByMonth(db, year);
  return {
    year,
    availableYears: years.includes(year) ? years : [...years, year].sort((a, b) => b - a),
    months,
    totalDealsWon: sum(months.map((month) => month.dealsWon)),
    totalRevenueCents: sum(months.map((month) => month.revenueCents)),
  };
}
