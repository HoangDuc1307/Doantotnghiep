import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import test from 'node:test';
import express from 'express';

process.env.AUTH_SECRET = 'rate-limit-http-test-secret-only';
process.env.DATABASE_URL = 'postgresql://127.0.0.1/rate_limit_http_test';
const { default: auth } = await import('./auth.js');
const { default: meals } = await import('./meal-plan.js');
const { default: nutrition } = await import('./nutrition.js');
const { default: foods } = await import('./foods.js');
const { createToken } = await import('../services/auth.service.js');
const { pool } = await import('../db/pool.js');

test('approved limits are wired into real routes before DB/provider access', async (t) => {
  let queries = 0;
  t.mock.method(pool, 'query', (sql) => { queries++; return Promise.resolve({ rows: sql.includes('FROM users u') ? [{ daily_calorie_target: 2000 }] : [] }); });
  t.mock.method(pool, 'connect', () => { queries++; throw new Error('Unexpected DB request'); });
  const app = express();
  app.use(express.json());
  app.use('/auth', auth);
  app.use('/meals', meals);
  app.use('/nutrition', nutrition);
  app.use('/foods', foods);
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const base = `http://127.0.0.1:${server.address().port}`;
  const token = createToken({ id: randomUUID(), name: 'QA' });
  const otherToken = createToken({ id: randomUUID(), name: 'Other QA' });
  const post = (path, bearer = token, extra = {}) => fetch(base + path, {
    method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${bearer}`, ...extra }, body: '{}',
  });

  for (let i = 0; i < 10; i++) assert.equal((await post(i % 2 ? '/auth/login' : '/auth/register', '', { 'x-forwarded-for': `192.0.2.${i}` })).status, 400);
  const authDenied = await post('/auth/login');
  assert.equal(authDenied.status, 429);
  assert.ok(Number(authDenied.headers.get('retry-after')) > 0);

  for (let i = 0; i < 10; i++) assert.equal((await post('/meals/suggestions')).status, 400);
  assert.equal((await post('/meals/suggestions')).status, 429);
  assert.equal((await post('/meals/suggestions', otherToken)).status, 400);
  assert.equal((await post('/meals/suggestions', 'invalid')).status, 401);

  for (let i = 0; i < 59; i++) assert.equal((await post('/nutrition/resolve')).status, 400);
  // Food selection and nutrition resolution share the lookup allowance.
  assert.equal((await post('/foods/invalid/select')).status, 400);
  assert.equal((await post('/nutrition/resolve')).status, 429);
  assert.equal((await post('/foods/invalid/select')).status, 429);
  assert.equal((await post('/nutrition/resolve', otherToken)).status, 400);
  assert.equal(queries, 0);
  const validRequestToken = createToken({ id: randomUUID(), name: 'Valid slot QA' });
  for (let i = 0; i < 10; i++) {
    const result = await fetch(base + '/meals/suggestions', {
      method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${validRequestToken}` },
      body: JSON.stringify({ meal_slot: 'lunch' }),
    });
    assert.equal(result.status, 400, `valid slot request ${i + 1} must reach empty-inventory validation`);
  }
  assert.equal(queries, 20);
  const blocked = await fetch(base + '/meals/suggestions', {
    method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${validRequestToken}` },
    body: JSON.stringify({ meal_slot: 'lunch' }),
  });
  assert.equal(blocked.status, 429);
  assert.ok(Number(blocked.headers.get('retry-after')) > 0);
  assert.equal(queries, 20);
});
