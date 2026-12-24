import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import test from 'node:test';
import express from 'express';

process.env.AUTH_SECRET = 'meal-http-test-secret-only';
process.env.DATABASE_URL = 'postgresql://127.0.0.1/meal_http_test';
process.env.MOTAPIS_API_KEY = 'meal-http-test-key-only';
process.env.MOTAPIS_BASE_URL = 'https://meal-http.invalid/v1';
process.env.AI_RETRY_COUNT = '1';
const { default: mealRouter } = await import('./meal-plan.js');
const { createToken } = await import('../services/auth.service.js');
const { pool } = await import('../db/pool.js');

test('meal-plan HTTP contracts with isolated inventory, persistence and AI', async (t) => {
  const ownerId = randomUUID();
  const otherId = randomUUID();
  const itemId = randomUUID();
  const foodId = randomUUID();
  const inventory = [{ id: itemId, name: 'Test rice', quantity: '500', unit: 'g', food_id: foodId,
    nutrition_food: { id: foodId, description: 'Test rice', energy_kcal_per_100g: '100', food_state: 'raw',
      base_quantity: 100, base_unit: 'g', source: 'TEST', source_id: 'rice', source_version: '1', source_url: 'https://example.test/nutrition', source_locator: 'fixture row',
      validation_status: 'validated', requires_inventory_confirmation: false } }];
  const plans = new Map();
  const recipes = new Map();
  const planItems = [];
  const ingredients = [];
  const transactions = [];
  let released = 0;
  let queries = 0;
  let providerCalls = 0;
  let providerUnavailable = false;
  let targetKcal = 2000;
  let inventoryAvailable = true;
  const rows = (values) => ({ rows: values, rowCount: values.length });

  async function query(sql, params = []) {
    queries += 1;
    if (['BEGIN', 'COMMIT', 'ROLLBACK'].includes(sql)) {
      transactions.push(sql);
      return rows([]);
    }
    if (sql.includes('FROM inventory_items i')) {
      assert.match(sql, /i\.user_id = \$1/);
      return rows(params[0] === ownerId && inventoryAvailable ? inventory : []);
    }
    if (sql.includes('FROM users u')) return rows([{ daily_calorie_target: targetKcal }]);
    if (sql.includes('INSERT INTO meal_plans')) {
      const plan = { id: randomUUID(), user_id: params[0], plan_date: params[1], target_kcal: params[2], total_kcal: params[3], status: 'confirmed' };
      plans.set(plan.id, plan);
      const { user_id, ...response } = plan;
      return rows([response]);
    }
    if (sql.includes('INSERT INTO recipes')) {
      const recipe = { recipe_id: randomUUID(), name: params[0], instructions: params[1] };
      recipes.set(recipe.recipe_id, recipe);
      return rows([{ id: recipe.recipe_id }]);
    }
    if (sql.includes('INSERT INTO recipe_ingredients')) {
      ingredients.push({ recipe_id: params[0], line_no: params[1], food_id: params[2], quantity: params[3], unit: params[4], food_name: 'Test rice' });
      return rows([]);
    }
    if (sql.includes('INSERT INTO meal_plan_items')) {
      planItems.push({ plan_id: params[0], line_no: params[1], recipe_id: params[2], meal_slot: params[3], servings: 1, energy_snapshot: params[4] });
      return rows([]);
    }
    if (sql.includes('FROM meal_plans mp')) {
      assert.match(sql, /mp\.user_id = \$1/);
      return rows([...plans.values()].filter((plan) => plan.user_id === params[0]).map(({ user_id, ...plan }) => ({
        ...plan,
        meal_names: planItems.filter((item) => item.plan_id === plan.id).map((item) => recipes.get(item.recipe_id).name),
        meal_slots: [...new Set(planItems.filter((item) => item.plan_id === plan.id).map((item) => item.meal_slot))],
      })));
    }
    if (sql.includes('FROM meal_plans WHERE')) {
      assert.match(sql, /id = \$1 AND user_id = \$2/);
      const plan = plans.get(params[0]);
      if (!plan || plan.user_id !== params[1]) return rows([]);
      const { user_id, ...response } = plan;
      return rows([response]);
    }
    if (sql.includes('FROM meal_plan_items mpi')) {
      return rows(planItems.filter((item) => item.plan_id === params[0]).map((item) => ({ ...item, ...recipes.get(item.recipe_id) })));
    }
    if (sql.includes('FROM recipe_ingredients ri')) return rows(ingredients.filter((item) => params[0].includes(item.recipe_id)));
    throw new Error(`Unexpected meal HTTP query: ${sql}`);
  }
  t.mock.method(pool, 'query', query);
  t.mock.method(pool, 'connect', async () => ({ query, release() { released += 1; } }));

  const app = express();
  app.use(express.json());
  app.use('/api/meal-plans', mealRouter);
  app.use((error, request, response, next) => response.status(500).json({ message: 'Test server error' }));
  const server = app.listen(0, '127.0.0.1');
  t.after(() => new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve())));
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}/api/meal-plans`;
  const realFetch = globalThis.fetch;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (String(url).startsWith(`${base}/`) || String(url) === base) return realFetch(url, options);
    assert.equal(String(url), 'https://meal-http.invalid/v1/chat/completions');
    providerCalls += 1;
    if (providerUnavailable) return { ok: false, status: 503 };
    return { ok: true, json: async () => ({ model: 'test-model', choices: [{ message: { content: JSON.stringify({ meals: [{
      name: 'Test cooked rice', ingredients: [{ inventoryId: itemId, quantity: 100, unit: 'g' }], steps: ['Cook rice.'],
    }] }) } }] }) };
  });

  async function request(method, path = '', body, authorization = `Bearer ${createToken({ id: ownerId, name: 'Test' })}`) {
    const response = await fetch(`${base}${path}`, {
      method,
      headers: { 'content-type': 'application/json', ...(authorization ? { authorization } : {}) },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    assert.match(response.headers.get('content-type'), /application\/json/);
    return { status: response.status, body: await response.json() };
  }
  const otherToken = `Bearer ${createToken({ id: otherId, name: 'Other' })}`;
  const meal = { name: 'Test cooked rice', ingredients: [{ inventoryId: itemId, quantity: 100, unit: 'g' }], steps: ['Cook rice.'] };
  const validPlan = { plan_date: '2026-12-23', meal_slot: 'lunch', meals: [meal] };

  await t.test('all four endpoints reject absent or invalid authentication before DB/AI access', async () => {
    for (const [method, path] of [['POST', '/suggestions'], ['POST', ''], ['GET', ''], ['GET', `/${randomUUID()}`]]) {
      for (const authorization of ['', 'Bearer invalid']) {
        const result = await request(method, path, method === 'POST' ? {} : undefined, authorization);
        assert.equal(result.status, 401);
        assert.equal(typeof result.body.message, 'string');
      }
    }
    assert.equal(queries, 0);
    assert.equal(providerCalls, 0);
  });

  await t.test('suggestions reject missing and invalid meal slots before DB/AI access', async () => {
    for (const body of [{}, { meal_slot: null }, { meal_slot: 'snack' }, { meal_slot: 3 }, { mealSlot: 'invalid' }]) {
      const result = await request('POST', '/suggestions', body);
      assert.equal(result.status, 400);
      assert.equal(typeof result.body.message, 'string');
    }
    assert.equal(queries, 0);
    assert.equal(providerCalls, 0);
  });

  await t.test('create rejects invalid dates, missing meals, missing/invalid/mixed slots before opening a transaction', async () => {
    for (const body of [
      {}, { ...validPlan, plan_date: '2026-02-30' }, { plan_date: validPlan.plan_date, meal_slot: 'lunch' },
      { plan_date: validPlan.plan_date, meals: [meal] }, { ...validPlan, meal_slot: 'snack' },
      { ...validPlan, meals: [{ ...meal, mealSlot: 'dinner' }] },
    ]) {
      const result = await request('POST', '', body);
      assert.equal(result.status, 400);
      assert.equal(typeof result.body.message, 'string');
    }
    assert.equal(queries, 0);
    assert.equal(released, 0);
  });

  await t.test('empty inventory and missing energy target reject suggestions without calling AI', async () => {
    assert.equal((await request('POST', '/suggestions', { meal_slot: 'lunch' }, otherToken)).status, 400);
    targetKcal = null;
    try {
      assert.equal((await request('POST', '/suggestions', { meal_slot: 'lunch' })).status, 400);
    } finally { targetKcal = 2000; }
    assert.equal(providerCalls, 0);
  });

  await t.test('missing AI configuration returns 503 without a provider call', async () => {
    delete process.env.MOTAPIS_API_KEY;
    try {
      const result = await request('POST', '/suggestions', { meal_slot: 'lunch' });
      assert.equal(result.status, 503);
      assert.equal(typeof result.body.message, 'string');
      assert.equal(providerCalls, 0);
    } finally { process.env.MOTAPIS_API_KEY = 'meal-http-test-key-only'; }
  });

  await t.test('unavailable AI returns a user-facing 502 without saving a plan', async () => {
    providerUnavailable = true;
    try {
      const result = await request('POST', '/suggestions', { meal_slot: 'dinner' });
      assert.equal(result.status, 502);
      assert.equal(typeof result.body.message, 'string');
      assert.equal(result.body.message.includes('meal-http-test-key-only'), false);
      assert.equal(plans.size, 0);
    } finally { providerUnavailable = false; }
    assert.equal(providerCalls, 1);
  });

  let suggestion;
  await t.test('valid camelCase slot suggestions return verified inventory quantities and computed kcal', async () => {
    const result = await request('POST', '/suggestions', { mealSlot: ' Lunch ' });
    assert.equal(result.status, 200);
    assert.equal(result.body.mealSlot, 'lunch');
    assert.equal(result.body.targetKcal, 2000);
    assert.equal(result.body.budgetKcal, 800);
    assert.equal(result.body.totalKcal, 100);
    assert.equal(result.body.confidence, 'estimated');
    assert.equal(result.body.meals[0].ingredients[0].inventoryId, itemId);
    assert.equal(result.body.meals[0].ingredients[0].kcal, 100);
    assert.equal(providerCalls, 2);
    suggestion = result.body;
  });

  let savedId;
  await t.test('suggestion can be saved with its per-meal slot; client kcal and user ID cannot override trusted data', async () => {
    const result = await request('POST', '', {
      plan_date: validPlan.plan_date, meals: suggestion.meals, total_kcal: 999999, target_kcal: 999999, user_id: otherId,
    });
    assert.equal(result.status, 201);
    assert.equal(result.body.total_kcal, 100);
    assert.equal(result.body.target_kcal, 2000);
    assert.equal(result.body.status, 'confirmed');
    assert.deepEqual(result.body.meal_names, ['Test cooked rice']);
    assert.equal(result.body.meals[0].mealSlot, 'lunch');
    assert.equal(result.body.meals[0].energySnapshot, 100);
    savedId = result.body.id;
    assert.equal(plans.get(savedId).user_id, ownerId);
    assert.deepEqual(transactions, ['BEGIN', 'COMMIT']);
    assert.equal(released, 1);
  });

  await t.test('list and detail return the owner plan including meals and ingredients', async () => {
    const listed = await request('GET');
    assert.equal(listed.status, 200);
    assert.equal(listed.body.length, 1);
    assert.equal(listed.body[0].id, savedId);
    assert.deepEqual(listed.body[0].meal_slots, ['lunch']);
    const detail = await request('GET', `/${savedId}`);
    assert.equal(detail.status, 200);
    assert.equal(detail.body.id, savedId);
    assert.equal(detail.body.total_kcal, 100);
    assert.equal(detail.body.meals[0].name, 'Test cooked rice');
    assert.equal(detail.body.meals[0].meal_slot, 'lunch');
    assert.equal(detail.body.meals[0].ingredients[0].food_name, 'Test rice');
    assert.equal(detail.body.meals[0].ingredients[0].quantity, 100);
  });

  await t.test('another user sees an empty list and cannot read owner or nonexistent plans', async () => {
    assert.deepEqual(await request('GET', '', undefined, otherToken), { status: 200, body: [] });
    for (const [id, token] of [[savedId, otherToken], [randomUUID(), undefined]]) {
      const result = await request('GET', `/${id}`, undefined, token);
      assert.equal(result.status, 404);
      assert.equal(typeof result.body.message, 'string');
    }
  });

  await t.test('create rejects foreign and overdrawn inventory, rolls back and releases each client', async () => {
    for (const ingredient of [{ inventoryId: randomUUID(), quantity: 100, unit: 'g' }, { inventoryId: itemId, quantity: 501, unit: 'g' }]) {
      const result = await request('POST', '', { ...validPlan, meals: [{ ...meal, ingredients: [ingredient] }] });
      assert.equal(result.status, 400);
      assert.equal(typeof result.body.message, 'string');
      assert.equal(plans.size, 1);
    }
    const otherResult = await request('POST', '', validPlan, otherToken);
    assert.equal(otherResult.status, 400);
    assert.equal(plans.size, 1);
    assert.deepEqual(transactions.slice(2), ['BEGIN', 'ROLLBACK', 'BEGIN', 'ROLLBACK', 'BEGIN', 'ROLLBACK']);
    assert.equal(released, 4);
  });

  await t.test('create rejects unavailable inventory and missing target without writing a plan', async () => {
    inventoryAvailable = false;
    try { assert.equal((await request('POST', '', validPlan)).status, 400); }
    finally { inventoryAvailable = true; }
    targetKcal = null;
    try { assert.equal((await request('POST', '', validPlan)).status, 400); }
    finally { targetKcal = 2000; }
    assert.equal(plans.size, 1);
    assert.deepEqual(transactions.slice(-4), ['BEGIN', 'ROLLBACK', 'BEGIN', 'ROLLBACK']);
    assert.equal(released, 6);
  });

  await t.test('partial recipes return 200 but saving rechecks energy and rolls back with no snapshots', async () => {
    const previous = inventory[0].nutrition_food;
    const planCount = plans.size, recipeCount = recipes.size, snapshotCount = planItems.length;
    inventory[0].nutrition_food = { ...previous, energy_kcal_per_100g: null };
    try {
      const result = await request('POST', '/suggestions', { meal_slot: 'lunch' });
      assert.equal(result.status, 200);
      assert.equal(result.body.totalKcal, null);
      assert.equal(result.body.knownKcal, null);
      assert.equal(result.body.differenceKcal, null);
      assert.equal(result.body.confidence, 'partial');
      assert.equal(result.body.meals[0].energySnapshot, null);
      const saved = await request('POST', '', { ...validPlan, meals: result.body.meals, total_kcal: 0 });
      assert.equal(saved.status, 400);
      assert.deepEqual(transactions.slice(-2), ['BEGIN', 'ROLLBACK']);
      assert.equal(plans.size, planCount);
      assert.equal(recipes.size, recipeCount);
      assert.equal(planItems.length, snapshotCount);
    } finally { inventory[0].nutrition_food = previous; }
  });
});
