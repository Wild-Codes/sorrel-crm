import type { DatabaseSync } from 'node:sqlite';
import type { PipelineStageSummary } from '../types';

type StageSummaryRow = {
  id: number;
  name: string;
  position: number;
  probability: number;
  deal_count: number;
  total_amount_cents: number;
  last_activity_at: string | null;
};

export function pipelineSummary(db: DatabaseSync): PipelineStageSummary[] {
  const rows = db
    .prepare(
      `SELECT s.id, s.name, s.position, s.probability,
              COUNT(DISTINCT d.id) AS deal_count,
              COALESCE(SUM(d.amount_cents), 0) AS total_amount_cents,
              MAX(a.occurred_at) AS last_activity_at
       FROM stages s
       LEFT JOIN deals d ON d.stage_id = s.id
       LEFT JOIN activities a ON a.deal_id = d.id
       WHERE s.kind = 'open'
       GROUP BY s.id, s.name, s.position, s.probability
       ORDER BY s.position`,
    )
    .all() as StageSummaryRow[];
  return rows.map((row) => ({
    stageId: row.id,
    name: row.name,
    position: row.position,
    probability: row.probability,
    dealCount: row.deal_count,
    totalAmountCents: row.total_amount_cents,
    lastActivityAt: row.last_activity_at,
  }));
}
