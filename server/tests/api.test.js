
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { app } from '../src/app.js';
import { Asset, Person } from '../src/models/index.js';

let db, ann, bob, cat, asset;
const post = (url, who, body) => request(app).post(`/api${url}`).set('X-User-Id', String(who._id)).send(body);

beforeAll(async () => {
  db = await MongoMemoryServer.create();
  await mongoose.connect(db.getUri());
  await Promise.all([Person.init(), Asset.init()]);
}, 120_000);
afterAll(async () => { await mongoose.disconnect(); await db.stop(); });
beforeEach(async () => {
  await Promise.all([Person.deleteMany(), Asset.deleteMany()]);
  [ann, bob, cat] = await Person.create(['ann', 'bob', 'cat'].map((n) => ({ name: n, team: 't', email: `${n}@x.io` })));
  asset = await Asset.create({ name: 'api', type: 'service' });
});

describe('claim workflow', () => {
  const url = (step) => `/assets/${asset._id}/${step}`;

  it('lets only one of two simultaneous claims win', async () => {
    const results = await Promise.all([post(url('claim'), ann), post(url('claim'), bob)]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
  });

  it('needs a handover and a second person', async () => {
    await post(url('claim'), ann);
    expect((await post(url('approve'), bob)).status).toBe(409);
    await post(url('handover'), ann, { accessConfirmed: true, docsReviewed: true, backupId: String(cat._id) });
    expect((await post(url('approve'), ann)).status).toBe(403);
    const done = await post(url('approve'), bob);
    expect(done.body).toMatchObject({ ownerId: String(ann._id), status: 'healthy' });
  });

  it('allows a new claim after expiry', async () => {
    await post(url('claim'), ann);
    await Asset.updateOne({ _id: asset._id }, { 'claim.expiresAt': new Date(0) });
    expect((await post(url('claim'), bob)).status).toBe(200);
  });
});

describe('validation and departure', () => {
  it('imports valid CSV rows and reports invalid rows by line', async () => {
  const csv = [
    'name,type,criticality,ownerEmail,backupEmail,ownerActivityShare,reviewEveryDays',
    'csv-import-api,service,high,bob@x.io,cat@x.io,60,30',
    'invalid-api,unknown,high,bob@x.io,cat@x.io,60,30',
  ].join('\n');

  const response = await post('/assets/import', bob, { csv });

  expect(response.status).toBe(200);
  expect(response.body.created).toBe(1);
  expect(response.body.errors).toHaveLength(1);
  expect(response.body.errors[0].row).toBe(3);

  expect(await Asset.exists({ name: 'csv-import-api' })).toBeTruthy();
});
  it('rejects bad input, bad ids, unknown assets and duplicates', async () => {
    expect((await post('/assets', ann, { name: '' })).status).toBe(400);
    expect((await request(app).get('/api/assets/nope')).status).toBe(400);
    expect((await request(app).get(`/api/assets/${ann._id}`)).status).toBe(404);
    expect((await post('/assets', ann, { name: 'api', type: 'service' })).status).toBe(409);
  });

  it('simulates without writing and matches the real departure', async () => {
    await Asset.updateOne({ _id: asset._id }, { ownerId: ann._id, backupId: bob._id, lastReviewedAt: new Date() });
    const [row] = (await request(app).get(`/api/people/${ann._id}/impact`)).body;
    expect((await Person.findById(ann._id)).active).toBe(true);
    await post(`/people/${ann._id}/depart`, bob);
    expect((await request(app).get(`/api/assets/${asset._id}`)).body.status).toBe(row.after);
  });
});
