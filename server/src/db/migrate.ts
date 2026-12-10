import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { withTransaction } from './connection';

const migrationsDir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'migrations');

type MigrateOptions = {
  now: () => Date;
  include?: (fileName: string) => boolean;
};

// False for a file that is still empty or holds only comments.
export function hasStatements(sql: string): boolean {
  return sql.replace(/--.*|\/\*[\s\S]*?(?:\*\/|$)/g, '').trim() !== '';
}

// Applies every .sql file in db/migrations that is not recorded in schema_migrations yet,
// in file-name order, and returns the names it applied. A file without statements is not
// recorded, so it is applied on a later run, once it has some.
export function runMigrations(db: DatabaseSync, { now, include }: MigrateOptions): string[] {
  db.exec(
    'CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY, applied_at TEXT NOT NULL)',
  );
  const recorded = db.prepare('SELECT name FROM schema_migrations').all();
  const done = new Set(recorded.map((row) => row.name));

  const pending = readdirSync(migrationsDir)
    .filter((fileName) => fileName.endsWith('.sql'))
    .sort()
    .filter((fileName) => !done.has(fileName) && (!include || include(fileName)));

  const applied: string[] = [];
  for (const fileName of pending) {
    const sql = readFileSync(path.join(migrationsDir, fileName), 'utf8');
    if (!hasStatements(sql)) continue;
    withTransaction(db, () => {
      db.exec(sql);
      db.prepare('INSERT INTO schema_migrations (name, applied_at) VALUES (?, ?)').run(
        fileName,
        now().toISOString(),
      );
    });
    applied.push(fileName);
  }
  return applied;
}
