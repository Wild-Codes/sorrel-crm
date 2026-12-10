import type { Express } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { createApp } from '../src/app';
import { openDatabase } from '../src/db/connection';
import { runMigrations } from '../src/db/migrate';
import { insertDeal, type NewDeal } from '../src/queries/deals';
import type { StageKind } from '../src/types';

export const FIXED_NOW = new Date('2026-06-15T10:00:00.000Z');
export const NOW = FIXED_NOW.toISOString();

// Default timestamp of fixture rows, two weeks before the fixed clock.
export const EARLIER = '2026-06-01T09:00:00.000Z';

// An in-memory database with the schema but without the demo data.
export function createTestDb(): DatabaseSync {
  const db = openDatabase(':memory:');
  runMigrations(db, { now: () => FIXED_NOW, include: (file) => file !== '002_demo_data.sql' });
  return db;
}

export function makeApp(db: DatabaseSync): Express {
  return createApp({ db, now: () => FIXED_NOW });
}

export function count(db: DatabaseSync, table: string): number {
  return Number(db.prepare(`SELECT COUNT(*) AS total FROM ${table}`).get()?.total);
}

function insert(db: DatabaseSync, sql: string, ...values: (string | number)[]): number {
  return Number(db.prepare(sql).run(...values).lastInsertRowid);
}

export function addUser(db: DatabaseSync, name = 'Sam'): number {
  const email = `user${count(db, 'users') + 1}@sorrel.example`;
  return insert(db, 'INSERT INTO users (name, email) VALUES (?, ?)', name, email);
}

type StageFields = { name: string; probability?: number; kind?: StageKind };

// Stages take their position from the order in which they are added.
export function addStage(db: DatabaseSync, fields: StageFields): number {
  const { name, probability = 50, kind = 'open' } = fields;
  const sql = 'INSERT INTO stages (name, position, probability, kind) VALUES (?, ?, ?, ?)';
  return insert(db, sql, name, count(db, 'stages') + 1, probability, kind);
}

export function addCompany(db: DatabaseSync, name = 'Acme'): number {
  return insert(db, 'INSERT INTO companies (name, industry) VALUES (?, ?)', name, 'Retail');
}

export function addContact(db: DatabaseSync, companyId: number, name = 'Robin Vale'): number {
  return insert(db, 'INSERT INTO contacts (company_id, name) VALUES (?, ?)', companyId, name);
}

// Creates a company and an owner for the deal unless they are given.
export function addDeal(db: DatabaseSync, fields: Partial<NewDeal> & { stageId: number }): number {
  return insertDeal(db, {
    title: 'Sample deal',
    contactId: null,
    amountCents: 100_000,
    expectedCloseDate: null,
    closedAt: null,
    createdAt: EARLIER,
    ...fields,
    companyId: fields.companyId ?? addCompany(db),
    ownerId: fields.ownerId ?? addUser(db),
  });
}

// Adds a note written by the owner of the deal.
export function addActivity(db: DatabaseSync, dealId: number, occurredAt = EARLIER): number {
  const sql = `INSERT INTO activities (deal_id, user_id, type, body, occurred_at, created_at)
               SELECT id, owner_id, 'note', 'Sample note', ?, ? FROM deals WHERE id = ?`;
  return insert(db, sql, occurredAt, occurredAt, dealId);
}
