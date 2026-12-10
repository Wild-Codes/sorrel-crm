import { Router } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { getCurrentUser } from '../currentUser';
import { notFound, validationError } from '../errors';
import { insertActivity } from '../queries/activities';
import {
  type DealChanges,
  getDeal,
  insertDeal,
  listDeals,
  moveDealToStage,
  updateDeal,
} from '../queries/deals';
import { companyExists, contactBelongsTo, findStage, findUser } from '../queries/lookups';
import type { DealDetail, Stage } from '../types';
import { parse, schemas } from '../validation';

function requireDeal(db: DatabaseSync, id: number): DealDetail {
  const deal = getDeal(db, id);
  if (!deal) throw notFound(`Deal ${id} does not exist`);
  return deal;
}

function requireStage(db: DatabaseSync, stageId: number): Stage {
  const stage = findStage(db, stageId);
  if (!stage) throw validationError(`stageId: stage ${stageId} does not exist`);
  return stage;
}

// The owner has to exist and the contact has to work for the deal's company.
function checkPeople(
  db: DatabaseSync,
  companyId: number,
  { ownerId, contactId }: { ownerId?: number; contactId?: number | null },
): void {
  if (ownerId !== undefined && !findUser(db, ownerId)) {
    throw validationError(`ownerId: user ${ownerId} does not exist`);
  }
  if (contactId != null && !contactBelongsTo(db, contactId, companyId)) {
    throw validationError(`contactId: contact ${contactId} does not belong to the deal's company`);
  }
}

export function dealsRouter(db: DatabaseSync, now: () => Date): Router {
  const router = Router();

  router.get('/', (req, res) => {
    res.json(listDeals(db, parse(schemas.dealFilters, req.query)));
  });

  router.post('/', (req, res) => {
    const body = parse(schemas.createDeal, req.body);
    if (!companyExists(db, body.companyId)) {
      throw validationError(`companyId: company ${body.companyId} does not exist`);
    }
    checkPeople(db, body.companyId, body);
    const stage = requireStage(db, body.stageId);

    const at = now().toISOString();
    const id = insertDeal(db, {
      ...body,
      contactId: body.contactId ?? null,
      expectedCloseDate: body.expectedCloseDate ?? null,
      closedAt: stage.kind === 'open' ? null : at,
      createdAt: at,
    });
    res.status(201).json(requireDeal(db, id));
  });

  router.get('/:id', (req, res) => {
    const { id } = parse(schemas.idParams, req.params);
    res.json(requireDeal(db, id));
  });

  router.patch('/:id', (req, res) => {
    const { id } = parse(schemas.idParams, req.params);
    const body = parse(schemas.updateDeal, req.body);
    const deal = requireDeal(db, id);
    checkPeople(db, deal.company.id, body);

    const at = now().toISOString();
    const changes: DealChanges = { ...body, updatedAt: at };
    if (body.stageId !== undefined && body.stageId !== deal.stage.id) {
      const stage = requireStage(db, body.stageId);
      changes.stageEnteredAt = at;
      changes.closedAt = stage.kind === 'open' ? null : at;
    }
    updateDeal(db, id, changes);
    res.json(requireDeal(db, id));
  });

  router.post('/:id/move', (req, res) => {
    const { id } = parse(schemas.idParams, req.params);
    const { stageId } = parse(schemas.moveDeal, req.body);
    const deal = requireDeal(db, id);
    requireStage(db, stageId);
    if (stageId !== deal.stage.id) {
      moveDealToStage(db, id, stageId, now().toISOString());
    }
    res.json(requireDeal(db, id));
  });

  router.post('/:id/activities', (req, res) => {
    const { id } = parse(schemas.idParams, req.params);
    const body = parse(schemas.createActivity, req.body);
    requireDeal(db, id);

    const at = now().toISOString();
    const activity = insertActivity(db, {
      ...body,
      dealId: id,
      userId: getCurrentUser(res).id,
      occurredAt: body.occurredAt ? new Date(body.occurredAt).toISOString() : at,
      createdAt: at,
    });
    res.status(201).json(activity);
  });

  return router;
}
