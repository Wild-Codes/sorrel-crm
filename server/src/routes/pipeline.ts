import { Router } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { pipelineSummary } from '../queries/pipeline';

export function pipelineRouter(db: DatabaseSync): Router {
  const router = Router();
  router.get('/summary', (_req, res) => res.json(pipelineSummary(db)));
  return router;
}
