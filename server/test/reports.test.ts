import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { addDeal, addStage, createTestDb, makeApp } from './helpers';

function setup() {
  const db = createTestDb();
  const lead = addStage(db, { name: 'Lead' });
  const won = addStage(db, { name: 'Won', probability: 100, kind: 'won' });
  const lost = addStage(db, { name: 'Lost', probability: 0, kind: 'lost' });
  return { db, app: makeApp(db), lead, won, lost };
}

describe('GET /api/reports/revenue', () => {
  it('groups won deals by the month they were closed in', async () => {
    const { db, app, lead, won, lost } = setup();
    addDeal(db, { stageId: won, amountCents: 500_000, closedAt: '2026-03-03T09:15:00.000Z' });
    addDeal(db, { stageId: won, amountCents: 250_000, closedAt: '2026-03-19T14:40:00.000Z' });
    addDeal(db, { stageId: won, amountCents: 120_000, closedAt: '2026-05-12T11:05:00.000Z' });
    addDeal(db, { stageId: won, amountCents: 300_000, closedAt: '2025-05-12T10:00:00.000Z' });
    addDeal(db, { stageId: lost, amountCents: 900_000, closedAt: '2026-05-12T16:20:00.000Z' });
    addDeal(db, { stageId: lead, amountCents: 700_000 });

    const res = await request(app).get('/api/reports/revenue?year=2026').expect(200);

    const { months } = res.body;
    expect(months).toHaveLength(12);
    expect(months[0]).toEqual({ month: '2026-01', dealsWon: 0, revenueCents: 0 });
    expect(months[2]).toEqual({ month: '2026-03', dealsWon: 2, revenueCents: 750_000 });
    expect(months[4]).toEqual({ month: '2026-05', dealsWon: 1, revenueCents: 120_000 });
    expect(months[11]).toEqual({ month: '2026-12', dealsWon: 0, revenueCents: 0 });
    expect(res.body).toMatchObject({ totalDealsWon: 3, totalRevenueCents: 870_000 });
  });

  it('defaults to the latest year with a closed deal and lists the available years', async () => {
    const { db, app, won, lost } = setup();
    addDeal(db, { stageId: lost, closedAt: '2024-09-12T10:00:00.000Z' });
    addDeal(db, { stageId: won, closedAt: '2025-02-19T10:00:00.000Z' });

    const latest = await request(app).get('/api/reports/revenue').expect(200);
    const other = await request(app).get('/api/reports/revenue?year=2023').expect(200);

    expect(latest.body).toMatchObject({ year: 2025, availableYears: [2025, 2024] });
    expect(latest.body.totalDealsWon).toBe(1);
    expect(other.body).toMatchObject({ year: 2023, availableYears: [2025, 2024, 2023] });
    expect(other.body.totalDealsWon).toBe(0);
  });

  it('uses the current year when no deal has been closed', async () => {
    const { app } = setup();
    const res = await request(app).get('/api/reports/revenue').expect(200);
    expect(res.body).toMatchObject({ year: 2026, availableYears: [2026], totalRevenueCents: 0 });
  });

  it('rejects an invalid year', async () => {
    const { app } = setup();
    for (const year of ['1999', '2101', '2026.5', 'next']) {
      const res = await request(app).get(`/api/reports/revenue?year=${year}`).expect(400);
      expect(res.body.error.code).toBe('validation_error');
    }
  });
});

describe('GET /api/reports/overview', () => {
  it('counts the open deals', async () => {
    const { db, app, lead, won } = setup();
    addDeal(db, { stageId: lead });
    addDeal(db, { stageId: lead });
    addDeal(db, { stageId: won, closedAt: '2026-05-12T10:00:00.000Z' });

    const res = await request(app).get('/api/reports/overview').expect(200);

    expect(res.body).toEqual({
      openDealCount: 2,
      openPipelineCents: expect.any(Number),
      weightedPipelineCents: expect.any(Number),
    });
  });
});
