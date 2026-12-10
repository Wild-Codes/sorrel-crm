import type { Express } from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import type { Activity } from '../src/types';
import {
  addActivity,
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
  const maya = addUser(db, 'Maya');
  const tom = addUser(db, 'Tom');
  const dealId = addDeal(db, { stageId: addStage(db, { name: 'Lead' }), ownerId: tom });
  return { db, app: makeApp(db), maya, tom, dealId };
}

function post(app: Express, dealId: number, body: object, userId?: string) {
  const req = request(app).post(`/api/deals/${dealId}/activities`);
  return (userId === undefined ? req : req.set('X-User-Id', userId)).send(body);
}

describe('POST /api/deals/:id/activities', () => {
  it('records an activity by the signed-in user, dated now by default', async () => {
    const { app, tom, dealId } = setup();
    const body = { type: 'call', body: '  Talked through the pricing.  ' };

    const res = await post(app, dealId, body, String(tom)).expect(201);

    expect(res.body).toEqual({
      id: expect.any(Number),
      dealId,
      type: 'call',
      body: 'Talked through the pricing.',
      occurredAt: NOW,
      createdAt: NOW,
      user: { id: tom, name: 'Tom' },
    });
    const deal = await request(app).get(`/api/deals/${dealId}`).expect(200);
    expect(deal.body).toMatchObject({ activities: [res.body], updatedAt: EARLIER });
  });

  it('accepts an explicit occurredAt and normalises it', async () => {
    const { app, dealId } = setup();
    const body = { type: 'meeting', body: 'Kick-off', occurredAt: '2026-06-10T08:30:00Z' };
    const res = await post(app, dealId, body).expect(201);
    expect(res.body).toMatchObject({ occurredAt: '2026-06-10T08:30:00.000Z', createdAt: NOW });
  });

  it('falls back to the first user without a known X-User-Id', async () => {
    const { app, maya, dealId } = setup();
    for (const userId of [undefined, 'abc', '999']) {
      const res = await post(app, dealId, { type: 'note', body: 'Voicemail.' }, userId).expect(201);
      expect(res.body.user).toEqual({ id: maya, name: 'Maya' });
    }
  });

  it('rejects invalid activities', async () => {
    const { app, dealId } = setup();
    const invalid = [
      { type: 'sms', body: 'Hello' },
      { type: 'note', body: '   ' },
      { type: 'note', body: 'a'.repeat(2001) },
      { type: 'note', body: 'Hello', occurredAt: '2026-06-10' },
      { type: 'note', body: 'Hello', userId: 1 },
    ];
    for (const body of invalid) {
      const res = await post(app, dealId, body).expect(400);
      expect(res.body.error.code).toBe('validation_error');
    }
  });

  it('responds 404 for an unknown deal', async () => {
    const { app } = setup();
    const res = await post(app, 999, { type: 'note', body: 'Hello' }).expect(404);
    expect(res.body.error.code).toBe('not_found');
  });
});

describe('GET /api/deals/:id', () => {
  it('lists the activities newest first', async () => {
    const { db, app, dealId } = setup();
    const first = addActivity(db, dealId, '2026-06-03T09:00:00.000Z');
    const second = addActivity(db, dealId, '2026-06-05T09:00:00.000Z');
    const third = addActivity(db, dealId, '2026-06-05T09:00:00.000Z');
    const fourth = addActivity(db, dealId, '2026-06-01T09:00:00.000Z');

    const res = await request(app).get(`/api/deals/${dealId}`).expect(200);

    const ids = res.body.activities.map((activity: Activity) => activity.id);
    expect(ids).toEqual([third, second, first, fourth]);
  });
});
