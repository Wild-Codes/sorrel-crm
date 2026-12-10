import express, { type Express } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { currentUser } from './currentUser';
import { errorHandler, unknownRoute } from './errors';
import { dealsRouter } from './routes/deals';
import { lookupsRouter } from './routes/lookups';
import { pipelineRouter } from './routes/pipeline';
import { reportsRouter } from './routes/reports';

export type AppOptions = {
  db: DatabaseSync;
  now: () => Date;
};

export function createApp({ db, now }: AppOptions): Express {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => res.json({ ok: true }));
  app.use('/api', currentUser(db));
  app.use('/api', lookupsRouter(db));
  app.use('/api/deals', dealsRouter(db, now));
  app.use('/api/pipeline', pipelineRouter(db));
  app.use('/api/reports', reportsRouter(db, now));

  app.use(unknownRoute);
  app.use(errorHandler);
  return app;
}
