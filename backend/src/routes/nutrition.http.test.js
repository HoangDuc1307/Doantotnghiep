import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import test from 'node:test';
import express from 'express';

process.env.AUTH_SECRET = 'nutrition-http-test-secret-only';
process.env.DATABASE_URL = 'postgresql://localhost/nutrition_http_test';
const { default: nutritionRouter } = await import('./nutrition.js');
const { createToken } = await import('../services/auth.service.js');
const { pool } = await import('../db/pool.js');

test('nutrition routes enforce authentication and validate HTTP requests', async (t) => {
  const app = express();
  app.use(express.json());
  app.use('/api/nutrition', nutritionRouter);
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve())));
  const base = `http://127.0.0.1:${server.address().port}/api/nutrition`;
  const token = createToken({ id: randomUUID(), name: 'Test' });

  async function post(path, body, authorization) {
    const response = await fetch(`${base}/${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(authorization ? { authorization } : {}) },
      body: JSON.stringify(body),
    });
    return { status: response.status, body: await response.json() };
  }

  for (const path of ['resolve', 'confirm']) {
    for (const authorization of [undefined, 'Bearer invalid']) {
      const result = await post(path, {}, authorization);
      assert.equal(result.status, 401);
      assert.equal(typeof result.body.message, 'string');
    }
  }

  for (const [path, body] of [
    ['resolve', {}],
    ['resolve', { barcode: '1234567' }],
    ['confirm', {}],
    ['confirm', { outcome_id: randomUUID(), food_id: 'invalid' }],
  ]) {
    const result = await post(path, body, `Bearer ${token}`);
    assert.equal(result.status, 400);
    assert.equal(typeof result.body.message, 'string');
  }
});

test('nutrition resolve and confirm scope results to the requesting user', async (t) => {
  const warnings = [];
  t.mock.method(console, 'warn', (...args) => warnings.push(args));
  const ownerId = randomUUID();
  const otherId = randomUUID();
  const foodId = randomUUID();
  const outcomes = new Map();
  let cacheFails = false;
  const food = { id: foodId, description: 'Test food', food_state: 'raw', base_quantity: 100, base_unit: 'g',
    source: 'TEST', source_id: 'food', source_version: '1', source_url: 'https://example.test/nutrition', source_locator: 'fixture row', energy_kcal_per_100g: '100', validation_status: 'validated', requires_inventory_confirmation: false };
  const originalQuery = pool.query;
  pool.query = async (sql, params) => {
    if (sql.includes('SELECT DISTINCT')) return { rows: params[0].includes('test food') || params[1] === '12345678' ? [food] : [] };
    if (sql.includes('INSERT INTO nutrition_lookup_cache')) {
      if (cacheFails) throw new Error('private cache failure');
      return { rows: [] };
    }
    if (sql.includes('INSERT INTO nutrition_match_outcomes')) {
      const id = randomUUID();
      outcomes.set(id, { owner: params[0], candidates: JSON.parse(params[6]) });
      return { rows: [{ id }] };
    }
    if (sql.includes('SELECT candidates FROM nutrition_match_outcomes')) {
      assert.match(sql, /user_id\s*=\s*\$2/);
      const outcome = outcomes.get(params[0]);
      return outcome?.owner === params[1] ? { rowCount: 1, rows: [outcome] } : { rowCount: 0, rows: [] };
    }
    if (sql.includes('FROM foods WHERE id')) return { rowCount: 1, rows: [food] };
    if (sql.includes('UPDATE nutrition_match_outcomes')) return { rowCount: 1, rows: [] };
    throw new Error(`Unexpected query: ${sql}`);
  };
  t.after(() => { pool.query = originalQuery; });
  const app = express();
  app.use(express.json());
  app.use('/api/nutrition', nutritionRouter);
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve())));
  const base = `http://127.0.0.1:${server.address().port}/api/nutrition`;
  async function post(path, body, userId) {
    const response = await fetch(`${base}/${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${createToken({ id: userId, name: 'Test' })}` },
      body: JSON.stringify(body),
    });
    return { status: response.status, body: await response.json() };
  }
  const matched = await post('resolve', { query: 'Test food' }, ownerId);
  assert.equal(matched.status, 200);
  assert.equal(matched.body.status, 'auto_match');
  assert.equal(matched.body.externalLookupStatus, 'not_requested');
  assert.equal(matched.body.candidates[0].id, foodId);
  const missing = await post('resolve', { query: 'Unknown food' }, ownerId);
  assert.equal(missing.status, 200);
  assert.equal(missing.body.status, 'no_match');
  assert.equal(missing.body.externalLookupStatus, 'not_requested');
  assert.deepEqual(missing.body.candidates, []);
  const barcodeMatch = await post('resolve', { barcode: '12345678' }, ownerId);
  assert.equal(barcodeMatch.status, 200);
  assert.equal(barcodeMatch.body.status, 'auto_match');
  assert.equal(barcodeMatch.body.candidates[0].id, foodId);

  const realFetch = globalThis.fetch;
  let providerCalls = 0;
  globalThis.fetch = (url, options) => {
    if (String(url).startsWith('https://world.openfoodfacts.org/')) {
      providerCalls += 1;
      return Promise.reject(new Error('simulated provider outage'));
    }
    return realFetch(url, options);
  };
  try {
    const localMatch = await post('resolve', { query: 'Test food', allow_external: true }, ownerId);
    assert.equal(localMatch.body.externalLookupStatus, 'not_requested');
    assert.equal(providerCalls, 0);
    const providerFailure = await post('resolve', { barcode: '87654321', allow_external: true }, ownerId);
    assert.equal(providerCalls, 1);
    assert.equal(providerFailure.status, 200);
    assert.equal(providerFailure.body.status, 'no_match');
    assert.equal(providerFailure.body.externalLookupStatus, 'unavailable');
    assert.deepEqual(providerFailure.body.externalCandidates, []);
    assert.ok(warnings.some(([message, context]) => message === '[nutrition.lookup] external lookup unavailable' && context.provider === 'open_food_facts'));
    assert.equal(JSON.stringify(warnings).includes('87654321'), false);
  } finally {
    globalThis.fetch = realFetch;
  }
  globalThis.fetch = (url, options) => String(url).startsWith('https://world.openfoodfacts.org/')
    ? Promise.resolve({ ok: true, json: async () => String(url).includes('87654321')
      ? { status: 1, product: { code: '87654321', product_name: 'Test', nutriments: {} } }
      : { status: 0 } })
    : realFetch(url, options);
  try {
    const found = await post('resolve', { barcode: '87654321', allow_external: true }, ownerId);
    assert.equal(found.body.externalLookupStatus, 'matched');
    assert.equal(found.body.externalCandidates.length, 1);
    const notFound = await post('resolve', { barcode: '87654322', allow_external: true }, ownerId);
    assert.equal(notFound.body.externalLookupStatus, 'no_match');
    cacheFails = true;
    const cacheFailure = await post('resolve', { barcode: '87654321', allow_external: true }, ownerId);
    assert.equal(cacheFailure.status, 200);
    assert.equal(cacheFailure.body.externalLookupStatus, 'unavailable');
    assert.equal(JSON.stringify(cacheFailure.body).includes('private cache failure'), false);
  } finally {
    cacheFails = false;
    globalThis.fetch = realFetch;
  }
  const oldKey = process.env.USDA_FDC_API_KEY;
  delete process.env.USDA_FDC_API_KEY;
  try {
    const unconfigured = await post('resolve', { query: 'Unknown food', allow_external: true }, ownerId);
    assert.equal(unconfigured.body.externalLookupStatus, 'unavailable');
  } finally {
    if (oldKey !== undefined) process.env.USDA_FDC_API_KEY = oldKey;
  }
  const body = { outcome_id: matched.body.outcomeId, food_id: foodId };
  assert.equal((await post('confirm', body, otherId)).status, 404);
  assert.equal((await post('confirm', { ...body, food_id: randomUUID() }, ownerId)).status, 400);
  const confirmed = await post('confirm', body, ownerId);
  assert.equal(confirmed.status, 200);
  assert.equal(confirmed.body.id, foodId);
});
