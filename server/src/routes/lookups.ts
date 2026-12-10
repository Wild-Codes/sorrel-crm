import { Router } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { listCompanies, listStages, listUsers } from '../queries/lookups';

export function lookupsRouter(db: DatabaseSync): Router {
  const router = Router();
  router.get('/users', (_req, res) => res.json(listUsers(db)));
  router.get('/stages', (_req, res) => res.json(listStages(db)));
  router.get('/companies', (_req, res) => res.json(listCompanies(db)));
  return router;
}
