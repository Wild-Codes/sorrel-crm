import type { DatabaseSync } from 'node:sqlite';
import type { Deal, DealDetail, StageKind } from '../types';
import type { DealFilters } from '../validation';
import { listActivities } from './activities';

type DealRow = {
  id: number;
  title: string;
  amount_cents: number;
  expected_close_date: string | null;
  stage_entered_at: string;
  closed_at: string | null;
  created_at: string;
  updated_at: string;
  company_id: number;
  company_name: string;
  company_industry: string;
  company_website: string | null;
  contact_id: number | null;
  contact_name: string | null;
  contact_title: string | null;
  contact_email: string | null;
  owner_id: number;
  owner_name: string;
  stage_id: number;
  stage_name: string;
  stage_kind: StageKind;
};

const DEAL_SELECT = `
  SELECT d.id, d.title, d.amount_cents, d.expected_close_date, d.stage_entered_at, d.closed_at,
         d.created_at, d.updated_at,
         c.id AS company_id, c.name AS company_name, c.industry AS company_industry,
         c.website AS company_website,
         ct.id AS contact_id, ct.name AS contact_name, ct.title AS contact_title,
         ct.email AS contact_email,
         u.id AS owner_id, u.name AS owner_name,
         s.id AS stage_id, s.name AS stage_name, s.kind AS stage_kind
  FROM deals d
  JOIN companies c ON c.id = d.company_id
  LEFT JOIN contacts ct ON ct.id = d.contact_id
  JOIN users u ON u.id = d.owner_id
  JOIN stages s ON s.id = d.stage_id`;

const ORDER_BY: Record<DealFilters['sort'], string> = {
  updated_desc: 'd.updated_at DESC, d.id',
  amount_desc: 'd.amount_cents DESC, d.id',
  amount_asc: 'd.amount_cents, d.id',
  close_date_asc: 'd.expected_close_date NULLS LAST, d.id',
};

function toDeal(row: DealRow): Deal {
  return {
    id: row.id,
    title: row.title,
    amountCents: row.amount_cents,
    expectedCloseDate: row.expected_close_date,
    stageEnteredAt: row.stage_entered_at,
    closedAt: row.closed_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    company: { id: row.company_id, name: row.company_name },
    contact:
      row.contact_id === null || row.contact_name === null
        ? null
        : { id: row.contact_id, name: row.contact_name },
    owner: { id: row.owner_id, name: row.owner_name },
    stage: { id: row.stage_id, name: row.stage_name, kind: row.stage_kind },
  };
}

export function listDeals(db: DatabaseSync, filters: DealFilters): Deal[] {
  const rows = db
    .prepare(
      `${DEAL_SELECT}
       WHERE (:status IS NULL OR s.kind = :status)
         AND (:stageId IS NULL OR d.stage_id = :stageId)
         AND (:ownerId IS NULL OR d.owner_id = :ownerId)
         AND (:search IS NULL
              OR LOWER(d.title) LIKE LOWER(:search) ESCAPE '\\'
              OR LOWER(c.name) LIKE LOWER(:search) ESCAPE '\\')
       ORDER BY ${ORDER_BY[filters.sort]}`,
    )
    .all({
      status: filters.status ?? null,
      stageId: filters.stageId ?? null,
      ownerId: filters.ownerId ?? null,
      search: filters.q ? `%${filters.q.replace(/[\\%_]/g, '\\$&')}%` : null,
    }) as DealRow[];
  return rows.map(toDeal);
}

export function getDeal(db: DatabaseSync, id: number): DealDetail | undefined {
  const row = db.prepare(`${DEAL_SELECT} WHERE d.id = ?`).get(id) as DealRow | undefined;
  if (!row) return undefined;
  const deal = toDeal(row);
  const { company, contact } = deal;
  return {
    ...deal,
    company: { ...company, industry: row.company_industry, website: row.company_website },
    contact: contact && { ...contact, title: row.contact_title, email: row.contact_email },
    activities: listActivities(db, id),
  };
}

export type NewDeal = {
  title: string;
  companyId: number;
  contactId: number | null;
  ownerId: number;
  stageId: number;
  amountCents: number;
  expectedCloseDate: string | null;
  closedAt: string | null;
  createdAt: string;
};

export function insertDeal(db: DatabaseSync, deal: NewDeal): number {
  const result = db
    .prepare(
      `INSERT INTO deals (title, company_id, contact_id, owner_id, stage_id, amount_cents,
                          expected_close_date, stage_entered_at, closed_at, created_at, updated_at)
       VALUES (:title, :companyId, :contactId, :ownerId, :stageId, :amountCents,
               :expectedCloseDate, :createdAt, :closedAt, :createdAt, :createdAt)`,
    )
    .run(deal);
  return Number(result.lastInsertRowid);
}

export type DealChanges = {
  title?: string;
  contactId?: number | null;
  ownerId?: number;
  stageId?: number;
  amountCents?: number;
  expectedCloseDate?: string | null;
  stageEnteredAt?: string;
  closedAt?: string | null;
  updatedAt: string;
};

const COLUMNS: Record<keyof DealChanges, string> = {
  title: 'title',
  contactId: 'contact_id',
  ownerId: 'owner_id',
  stageId: 'stage_id',
  amountCents: 'amount_cents',
  expectedCloseDate: 'expected_close_date',
  stageEnteredAt: 'stage_entered_at',
  closedAt: 'closed_at',
  updatedAt: 'updated_at',
};

export function updateDeal(db: DatabaseSync, id: number, changes: DealChanges): void {
  const keys = (Object.keys(COLUMNS) as (keyof DealChanges)[]).filter(
    (key) => changes[key] !== undefined,
  );
  const columns = keys.map((key) => `${COLUMNS[key]} = ?`).join(', ');
  const values = keys.map((key) => changes[key] ?? null);
  db.prepare(`UPDATE deals SET ${columns} WHERE id = ?`).run(...values, id);
}

export function moveDealToStage(
  db: DatabaseSync,
  dealId: number,
  stageId: number,
  at: string,
): void {
  db.prepare(
    'UPDATE deals SET stage_id = ?, stage_entered_at = ?, updated_at = ? WHERE id = ?',
  ).run(stageId, at, at, dealId);
}
