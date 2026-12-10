// `npm run db:reset`: empties the database in place and rebuilds it from the migrations.
// The file itself is never deleted, so this also works while the API is running.
import { config } from '../config';
import { openDatabase, withTransaction } from './connection';
import { runMigrations } from './migrate';

const db = openDatabase(config.dbPath);

db.exec('PRAGMA foreign_keys = OFF');
withTransaction(db, () => {
  // Views sort before tables here, so a view is dropped before the tables it reads from.
  const objects = db
    .prepare(
      `SELECT type, name FROM sqlite_master
       WHERE type IN ('view', 'table') AND name NOT LIKE 'sqlite_%'
       ORDER BY type DESC`,
    )
    .all();
  for (const { type, name } of objects) {
    db.exec(`DROP ${type === 'view' ? 'VIEW' : 'TABLE'} "${name}"`);
  }
});
db.exec('PRAGMA foreign_keys = ON');

const applied = runMigrations(db, { now: () => new Date() });
const deals = db.prepare('SELECT COUNT(*) AS count FROM deals').get();
db.close();

console.log(`Database reset: ${applied.length} migrations applied, ${deals?.count} deals.`);
