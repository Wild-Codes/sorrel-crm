import { Router } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { pipelineOverview, revenueReport } from '../queries/reports';
import { parse, schemas } from '../validation';

export function reportsRouter(db: DatabaseSync, now: () => Date): Router {
  const router = Router();

  router.get('/overview', (_req, res) => res.json(pipelineOverview(db)));

  router.get('/revenue', (req, res) => {
    const { year } = parse(schemas.revenueQuery, req.query);
    res.json(revenueReport(db, year, now().getUTCFullYear()));
  });

  return router;
}
