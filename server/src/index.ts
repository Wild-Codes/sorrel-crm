import { createApp } from './app';
import { config } from './config';
import { openDatabase } from './db/connection';
import { runMigrations } from './db/migrate';

const now = () => new Date();
const db = openDatabase(config.dbPath);
const applied = runMigrations(db, { now });
const app = createApp({ db, now });

app.listen(config.port, config.host, (error) => {
  if (error) {
    if ('code' in error && error.code === 'EADDRINUSE') {
      console.error(
        `Port ${config.port} is already in use. Stop the other process or set SORREL_API_PORT to a free port.`,
      );
    } else {
      console.error(error);
    }
    process.exit(1);
  }
  console.log(`Sorrel API listening on http://${config.host}:${config.port}`);
  console.log(`Database: ${config.dbPath} (migrations applied: ${applied.length})`);
});
