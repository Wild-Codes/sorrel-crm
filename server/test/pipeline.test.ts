import request from 'supertest';
import { describe, expect, it } from 'vitest';
import type { PipelineStageSummary } from '../src/types';
import { addActivity, addDeal, addStage, createTestDb, makeApp } from './helpers';

function createPipelineApp() {
  const db = createTestDb();
  const lead = addStage(db, { name: 'Lead', probability: 20 });
  const demo = addStage(db, { name: 'Demo', probability: 50 });
  addStage(db, { name: 'Contract', probability: 80 });
  const won = addStage(db, { name: 'Won', probability: 100, kind: 'won' });

  // Each deal gets one activity per listed day of May 2026, at 09:00 UTC.
  const deal = (stageId: number, title: string, amountCents: number, activityDays: number[]) => {
    const dealId = addDeal(db, { stageId, title, amountCents });
    for (const day of activityDays) {
      addActivity(db, dealId, `2026-05-${day}T09:00:00.000Z`);
    }
  };
  deal(lead, 'Acme onboarding', 100_000, [10, 14]);
  deal(lead, 'Birch renewal', 100_000, []);
  deal(lead, 'Cedar expansion', 400_000, [11, 15, 19]);
  deal(demo, 'Dune pilot', 250_000, [12, 16, 20]);
  deal(demo, 'Elm add-on', 50_000, [18]);
  deal(won, 'Fir contract', 900_000, [17, 21]);

  return makeApp(db);
}

describe('GET /api/pipeline/summary', () => {
  const app = createPipelineApp();

  it('counts each deal once when it has several activities', async () => {
    const res = await request(app).get('/api/pipeline/summary').expect(200);

    expect(res.body).toMatchInlineSnapshot(`
      [
        {
          "dealCount": 3,
          "lastActivityAt": "2026-05-19T09:00:00.000Z",
          "name": "Lead",
          "position": 1,
          "probability": 20,
          "stageId": 1,
          "totalAmountCents": 1500000,
        },
        {
          "dealCount": 2,
          "lastActivityAt": "2026-05-20T09:00:00.000Z",
          "name": "Demo",
          "position": 2,
          "probability": 50,
          "stageId": 2,
          "totalAmountCents": 800000,
        },
        {
          "dealCount": 0,
          "lastActivityAt": null,
          "name": "Contract",
          "position": 3,
          "probability": 80,
          "stageId": 3,
          "totalAmountCents": 0,
        },
      ]
    `);
  });

  it('returns open stages in board order, including stages without deals', async () => {
    const res = await request(app).get('/api/pipeline/summary').expect(200);

    const stages = res.body.map((stage: PipelineStageSummary) => [stage.position, stage.name]);
    expect(stages).toEqual([
      [1, 'Lead'],
      [2, 'Demo'],
      [3, 'Contract'],
    ]);
  });

  it('reports the most recent activity of each stage', async () => {
    const res = await request(app).get('/api/pipeline/summary').expect(200);

    const [lead, demo, contract] = res.body;
    expect(lead.lastActivityAt).toBe('2026-05-19T09:00:00.000Z');
    expect(demo.lastActivityAt).toBe('2026-05-20T09:00:00.000Z');
    expect(contract.lastActivityAt).toBeNull();
  });
});
