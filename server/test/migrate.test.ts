import { describe, expect, it } from 'vitest';
import { openDatabase } from '../src/db/connection';
import { hasStatements, runMigrations } from '../src/db/migrate';
import { count, FIXED_NOW } from './helpers';

const now = () => FIXED_NOW;

describe('hasStatements', () => {
  it('is false until a migration file has SQL to run', () => {
    const comments = '-- Adds a column.\n\n/* The statement\n   comes later. */\n';
    expect(hasStatements('')).toBe(false);
    expect(hasStatements(comments)).toBe(false);
    expect(hasStatements(`${comments}ALTER TABLE deals ADD COLUMN note TEXT;\n`)).toBe(true);
  });
});

describe('runMigrations', () => {
  it('applies each migration file once', () => {
    const db = openDatabase(':memory:');

    const applied = runMigrations(db, { now });
    expect(applied.slice(0, 2)).toEqual(['001_init.sql', '002_demo_data.sql']);
    expect(count(db, 'schema_migrations')).toBe(applied.length);

    expect(runMigrations(db, { now })).toEqual([]);
    expect(count(db, 'schema_migrations')).toBe(applied.length);
  });

  it('rolls a failing migration back completely', () => {
    const db = openDatabase(':memory:');
    // 001_init.sql creates five other tables before it reaches this one and fails.
    db.exec('CREATE TABLE activities (id INTEGER PRIMARY KEY)');

    expect(() => runMigrations(db, { now })).toThrow(/already exists/);

    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all();
    expect(tables.map((table) => table.name).sort()).toEqual(['activities', 'schema_migrations']);
    expect(count(db, 'schema_migrations')).toBe(0);
  });

  it('loads the demo data into an empty database', () => {
    const db = openDatabase(':memory:');

    runMigrations(db, { now });

    expect(count(db, 'deals')).toBe(28);
    expect(count(db, 'activities')).toBe(32);
    expect(count(db, 'stages')).toBe(6);
    expect(count(db, 'users')).toBe(4);
  });
});
