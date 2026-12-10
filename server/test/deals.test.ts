import type { Express } from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import type { Deal } from '../src/types';
import {
  addCompany,
  addContact,
  addDeal,
  addStage,
  addUser,
  createTestDb,
  EARLIER,
  makeApp,
  NOW,
} from './helpers';

function setup() {
  const db = createTestDb();
  const lead = addStage(db, { name: 'Lead' });
  const demo = addStage(db, { name: 'Demo' });
  const won = addStage(db, { name: 'Won', probability: 100, kind: 'won' });
  const maya = addUser(db, 'Maya');
  const tom = addUser(db, 'Tom');
  const acme = addCompany(db, 'Acme');
  const birch = addCompany(db, '100% Birch');
  const input = { title: 'Rollout', companyId: acme, ownerId: maya, stageId: lead, amountCents: 0 };
  return { db, app: makeApp(db), lead, demo, won, maya, tom, acme, birch, input };
}

const create = (app: Express, body: object) => request(app).post('/api/deals').send(body);
const patch = (app: Express, id: number, body: object) =>
  request(app).patch(`/api/deals/${id}`).send(body);
const move = (app: Express, id: number, stageId: number) =>
  request(app).post(`/api/deals/${id}/move`).send({ stageId });

async function listIds(app: Express, query = ''): Promise<number[]> {
  const res = await request(app).get(`/api/deals?${query}`).expect(200);
  return res.body.map((deal: Deal) => deal.id);
}

describe('GET /api/deals', () => {
  it('filters by status, stage and owner', async () => {
    const { db, app, lead, demo, won, maya, tom } = setup();
    const first = addDeal(db, { stageId: lead, ownerId: maya });
    const second = addDeal(db, { stageId: demo, ownerId: tom });
    const third = addDeal(db, { stageId: won, ownerId: tom, closedAt: EARLIER });

    expect(await listIds(app)).toEqual([first, second, third]);
    expect(await listIds(app, 'status=open')).toEqual([first, second]);
    expect(await listIds(app, 'status=won')).toEqual([third]);
    expect(await listIds(app, `stageId=${demo}`)).toEqual([second]);
    expect(await listIds(app, `ownerId=${tom}`)).toEqual([second, third]);
    expect(await listIds(app, `status=open&ownerId=${tom}`)).toEqual([second]);
  });

  it('searches deal titles and company names, ignoring case', async () => {
    const { db, app, lead, acme, birch } = setup();
    const annual = addDeal(db, { stageId: lead, companyId: acme, title: 'Annual plan' });
    const starter = addDeal(db, { stageId: lead, companyId: birch, title: 'Starter plan' });
    const deposit = addDeal(db, { stageId: lead, companyId: acme, title: '50% deposit' });

    expect(await listIds(app, 'q=ANNUAL')).toEqual([annual]);
    expect(await listIds(app, 'q=birch')).toEqual([starter]);
    expect(await listIds(app, 'q=%25')).toEqual([starter, deposit]);
    expect(await listIds(app, 'q=_')).toEqual([]);
  });

  it('sorts by last update, amount or expected close date', async () => {
    const { db, app, lead } = setup();
    // A fixture deal was last updated when it was created.
    const deal = (amountCents: number, expectedCloseDate: string | null, day: number) => {
      const createdAt = `2026-06-0${day}T09:00:00.000Z`;
      return addDeal(db, { stageId: lead, amountCents, expectedCloseDate, createdAt });
    };
    const a = deal(30_000, null, 2);
    const b = deal(10_000, '2026-08-01', 3);
    const c = deal(20_000, '2026-07-01', 1);
    const d = deal(20_000, '2026-07-01', 1);

    expect(await listIds(app)).toEqual([b, a, c, d]);
    expect(await listIds(app, 'sort=updated_desc')).toEqual([b, a, c, d]);
    expect(await listIds(app, 'sort=amount_desc')).toEqual([a, c, d, b]);
    expect(await listIds(app, 'sort=amount_asc')).toEqual([b, c, d, a]);
    expect(await listIds(app, 'sort=close_date_asc')).toEqual([c, d, b, a]);
  });

  it('rejects unknown query values', async () => {
    const { app } = setup();
    for (const query of ['status=closed', 'sort=newest', 'stageId=abc', 'ownerId=0', 'page=2']) {
      const res = await request(app).get(`/api/deals?${query}`).expect(400);
      expect(res.body.error.code).toBe('validation_error');
    }
  });
});

describe('GET /api/deals/:id', () => {
  it('responds 404 for an unknown deal and 400 for an invalid id', async () => {
    const { app } = setup();
    const missing = await request(app).get('/api/deals/999').expect(404);
    expect(missing.body.error.code).toBe('not_found');
    const invalid = await request(app).get('/api/deals/abc').expect(400);
    expect(invalid.body.error.code).toBe('validation_error');
  });
});

describe('POST /api/deals', () => {
  it('creates a deal with defaults', async () => {
    const { app, lead, maya, acme, input } = setup();
    const body = { ...input, title: '  Rollout  ', amountCents: 5000 };

    const res = await create(app, body).expect(201);

    expect(res.body).toEqual({
      id: expect.any(Number),
      title: 'Rollout',
      amountCents: 5000,
      expectedCloseDate: null,
      stageEnteredAt: NOW,
      closedAt: null,
      createdAt: NOW,
      updatedAt: NOW,
      company: { id: acme, name: 'Acme', industry: 'Retail', website: null },
      contact: null,
      owner: { id: maya, name: 'Maya' },
      stage: { id: lead, name: 'Lead', kind: 'open' },
      activities: [],
    });
    await request(app).get(`/api/deals/${res.body.id}`).expect(200, res.body);
  });

  it('closes a deal that is created in a won stage', async () => {
    const { app, won, input } = setup();
    const body = { ...input, stageId: won, expectedCloseDate: '2026-06-30' };
    const res = await create(app, body).expect(201);
    expect(res.body).toMatchObject({ closedAt: NOW, expectedCloseDate: '2026-06-30' });
  });

  it('rejects invalid bodies', async () => {
    const { app, input } = setup();
    const invalid = [
      { ...input, title: '   ' },
      { ...input, amountCents: 12.5 },
      { ...input, amountCents: -1 },
      { ...input, expectedCloseDate: '2026-02-30' },
      { ...input, probability: 50 },
      { title: 'Only a title' },
    ];
    for (const body of invalid) {
      const res = await create(app, body).expect(400);
      expect(res.body.error.code).toBe('validation_error');
    }
    expect(await listIds(app)).toEqual([]);
  });

  it('rejects ids that do not exist', async () => {
    const { app, input } = setup();
    for (const field of ['companyId', 'ownerId', 'stageId', 'contactId']) {
      const res = await create(app, { ...input, [field]: 999 }).expect(400);
      expect(res.body.error.code).toBe('validation_error');
      expect(res.body.error.message).toContain(field);
    }
  });

  it('rejects a contact from another company', async () => {
    const { db, app, birch, input } = setup();
    const contactId = addContact(db, birch);
    await create(app, { ...input, contactId }).expect(400);
    const res = await create(app, { ...input, companyId: birch, contactId }).expect(201);
    expect(res.body.contact).toMatchObject({ id: contactId, name: 'Robin Vale' });
  });
});

describe('PATCH /api/deals/:id', () => {
  it('updates the given fields', async () => {
    const { db, app, lead, maya, tom } = setup();
    const id = addDeal(db, { stageId: lead, ownerId: maya, expectedCloseDate: '2026-07-01' });
    const changes = { title: 'Renamed', amountCents: 2500, expectedCloseDate: null };

    const res = await patch(app, id, { ...changes, ownerId: tom }).expect(200);

    expect(res.body).toMatchObject({ ...changes, owner: { id: tom, name: 'Tom' }, updatedAt: NOW });
  });

  it('rejects invalid changes', async () => {
    const { db, app, lead } = setup();
    const id = addDeal(db, { stageId: lead });
    await patch(app, id, {}).expect(400);
    await patch(app, id, { companyId: 1 }).expect(400);
    await patch(app, id, { ownerId: 999 }).expect(400);
    await patch(app, id, { stageId: 999 }).expect(400);
    await patch(app, 999, { title: 'Renamed' }).expect(404);
  });

  it('moving to Won through PATCH sets closedAt', async () => {
    const { db, app, lead, won } = setup();
    const id = addDeal(db, { stageId: lead });
    const res = await patch(app, id, { stageId: won }).expect(200);
    expect(res.body).toMatchObject({ stage: { id: won }, stageEnteredAt: NOW, closedAt: NOW });
  });

  it('re-opening through PATCH clears closedAt', async () => {
    const { db, app, lead, won } = setup();
    const id = addDeal(db, { stageId: won, closedAt: EARLIER });
    const res = await patch(app, id, { stageId: lead }).expect(200);
    expect(res.body).toMatchObject({ stage: { id: lead }, stageEnteredAt: NOW, closedAt: null });
  });

  it('saving without a stage change keeps stageEnteredAt', async () => {
    const { db, app, won } = setup();
    const id = addDeal(db, { stageId: won, closedAt: EARLIER });
    const res = await patch(app, id, { title: 'Renamed', stageId: won }).expect(200);
    expect(res.body).toMatchObject({ stageEnteredAt: EARLIER, closedAt: EARLIER, updatedAt: NOW });
  });
});

describe('POST /api/deals/:id/move', () => {
  it('moves the deal and resets stageEnteredAt', async () => {
    const { db, app, lead, demo } = setup();
    const id = addDeal(db, { stageId: lead });
    const res = await move(app, id, demo).expect(200);
    expect(res.body.stage.id).toBe(demo);
    expect(res.body.stageEnteredAt).toBe(NOW);
    expect(res.body.updatedAt).toBe(NOW);
  });

  it('rejects an unknown stage', async () => {
    const { db, app, lead } = setup();
    const id = addDeal(db, { stageId: lead });
    const res = await move(app, id, 999).expect(400);
    expect(res.body.error.code).toBe('validation_error');
    await move(app, 999, lead).expect(404);
  });

  it('does nothing when the deal is already in that stage', async () => {
    const { db, app, lead } = setup();
    const id = addDeal(db, { stageId: lead });
    const res = await move(app, id, lead).expect(200);
    expect(res.body.stage.id).toBe(lead);
    expect(res.body.stageEnteredAt).toBe(EARLIER);
    expect(res.body.updatedAt).toBe(EARLIER);
  });
});
