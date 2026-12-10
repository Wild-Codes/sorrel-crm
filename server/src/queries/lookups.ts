import type { DatabaseSync } from 'node:sqlite';
import type { CompanyOption, Stage, User } from '../types';

export function listUsers(db: DatabaseSync): User[] {
  return db.prepare('SELECT id, name, email FROM users ORDER BY id').all() as User[];
}

export function findUser(db: DatabaseSync, id: number): User | undefined {
  return db.prepare('SELECT id, name, email FROM users WHERE id = ?').get(id) as User | undefined;
}

export function firstUser(db: DatabaseSync): User | undefined {
  return db.prepare('SELECT id, name, email FROM users ORDER BY id LIMIT 1').get() as
    User | undefined;
}

export function listStages(db: DatabaseSync): Stage[] {
  return db
    .prepare('SELECT id, name, position, probability, kind FROM stages ORDER BY position')
    .all() as Stage[];
}

export function findStage(db: DatabaseSync, id: number): Stage | undefined {
  return db
    .prepare('SELECT id, name, position, probability, kind FROM stages WHERE id = ?')
    .get(id) as Stage | undefined;
}

export function companyExists(db: DatabaseSync, id: number): boolean {
  return db.prepare('SELECT id FROM companies WHERE id = ?').get(id) !== undefined;
}

export function contactBelongsTo(db: DatabaseSync, contactId: number, companyId: number): boolean {
  const sql = 'SELECT id FROM contacts WHERE id = ? AND company_id = ?';
  return db.prepare(sql).get(contactId, companyId) !== undefined;
}

type CompanyContactRow = {
  id: number;
  name: string;
  contact_id: number | null;
  contact_name: string | null;
};

export function listCompanies(db: DatabaseSync): CompanyOption[] {
  const rows = db
    .prepare(
      `SELECT c.id, c.name, ct.id AS contact_id, ct.name AS contact_name
       FROM companies c
       LEFT JOIN contacts ct ON ct.company_id = c.id
       ORDER BY c.name, c.id, ct.name, ct.id`,
    )
    .all() as CompanyContactRow[];

  const companies: CompanyOption[] = [];
  for (const row of rows) {
    let company = companies.at(-1);
    if (company?.id !== row.id) {
      company = { id: row.id, name: row.name, contacts: [] };
      companies.push(company);
    }
    if (row.contact_id !== null && row.contact_name !== null) {
      company.contacts.push({ id: row.contact_id, name: row.contact_name });
    }
  }
  return companies;
}
