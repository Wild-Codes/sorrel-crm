import type { DatabaseSync } from 'node:sqlite';
import type { Activity, ActivityType } from '../types';

type ActivityRow = {
  id: number;
  deal_id: number;
  type: ActivityType;
  body: string;
  occurred_at: string;
  created_at: string;
  user_id: number;
  user_name: string;
};

const ACTIVITY_SELECT = `
  SELECT a.id, a.deal_id, a.type, a.body, a.occurred_at, a.created_at,
         u.id AS user_id, u.name AS user_name
  FROM activities a
  JOIN users u ON u.id = a.user_id`;

function toActivity(row: ActivityRow): Activity {
  return {
    id: row.id,
    dealId: row.deal_id,
    type: row.type,
    body: row.body,
    occurredAt: row.occurred_at,
    createdAt: row.created_at,
    user: { id: row.user_id, name: row.user_name },
  };
}

export function listActivities(db: DatabaseSync, dealId: number): Activity[] {
  const rows = db
    .prepare(`${ACTIVITY_SELECT} WHERE a.deal_id = ? ORDER BY a.occurred_at DESC, a.id DESC`)
    .all(dealId) as ActivityRow[];
  return rows.map(toActivity);
}

export type NewActivity = {
  dealId: number;
  userId: number;
  type: ActivityType;
  body: string;
  occurredAt: string;
  createdAt: string;
};

export function insertActivity(db: DatabaseSync, activity: NewActivity): Activity {
  const result = db
    .prepare(
      `INSERT INTO activities (deal_id, user_id, type, body, occurred_at, created_at)
       VALUES (:dealId, :userId, :type, :body, :occurredAt, :createdAt)`,
    )
    .run(activity);
  const row = db.prepare(`${ACTIVITY_SELECT} WHERE a.id = ?`).get(result.lastInsertRowid);
  return toActivity(row as ActivityRow);
}
