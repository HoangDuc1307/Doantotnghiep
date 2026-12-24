import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import pg from 'pg';

const databaseUrl = process.env.TEST_DATABASE_URL || process.env.DATABASE_URL;
const enabled = process.env.RUN_DB_INTEGRATION_TESTS === '1' && Boolean(databaseUrl);

test('normalization SQL binds selected proof to owner/item/name and never persists partial kcal', { skip: !enabled && 'Requires local DB integration opt-in' }, async (t) => {
  process.env.DATABASE_URL ??= databaseUrl;
  const { pool } = await import('../db/pool.js');
  const inventory = await import('./inventory.controller.js');
  const meals = await import('./meal-plan.controller.js');
  const { resolveNutrition, confirmNutritionMatch } = await import('../services/nutrition/nutrition-lookup.service.js');
  const db = new pg.Pool({ connectionString: databaseUrl, max: 1 });
  const client = await db.connect();
  const owner = randomUUID(), other = randomUUID(), profile = randomUUID(), verified = randomUUID();
  const name = 'qa-normalization-' + profile;
  const rows = (await client.query('SELECT 1')).rows;
  assert.equal(rows.length, 1);
  let sequence = 0, savepoint;
  const transport = {
    async query(sql, params) {
      if (sql === 'BEGIN') { savepoint = 'runtime_' + (++sequence); return client.query('SAVEPOINT ' + savepoint); }
      if (sql === 'COMMIT') return client.query('RELEASE SAVEPOINT ' + savepoint);
      if (sql === 'ROLLBACK') {
        await client.query('ROLLBACK TO SAVEPOINT ' + savepoint);
        return client.query('RELEASE SAVEPOINT ' + savepoint);
      }
      return client.query(sql, params);
    },
    release() {},
  };
  async function call(action, body, id, userId = owner) {
    let status = 200, value, error;
    await action({ body, params: { id }, user: { id: userId } }, {
      status(code) { status = code; return this; }, json(data) { value = data; return this; },
    }, (reason) => { error = reason; });
    if (error) throw error;
    return { status, body: value };
  }
  try {
    await client.query('BEGIN');
    await client.query(`INSERT INTO users (id, name, email, password_hash, daily_calorie_target) VALUES
      ($1, 'Normalization QA', $2, 'fixture-not-for-login', 2000), ($3, 'Other QA', $4, 'fixture-not-for-login', 2000)`,
    [owner, owner + '@example.test', other, other + '@example.test']);
    await client.query(`INSERT INTO foods (id, description, normalized_name, base_quantity, base_unit, energy_kcal_per_100g,
      source, source_id, source_version, source_url, source_locator, food_state, validation_status, requires_inventory_confirmation)
      VALUES ($1::uuid, $2, $2, 100, 'g', 100, 'TEST_NORMALIZATION', $1::text, '1', 'https://example.test/nutrition', 'fixture row', 'raw', 'reference_only', TRUE),
      ($3::uuid, $4, $4, 100, 'g', 100, 'TEST_NORMALIZATION', $3::text, '1', 'https://example.test/nutrition', 'fixture row', 'raw', 'validated', FALSE)`,
    [profile, name, verified, name + '-verified']);
    t.mock.method(pool, 'query', (sql, params) => client.query(sql, params));
    t.mock.method(pool, 'connect', async () => transport);
    const outcome = await resolveNutrition({ userId: owner, query: name });
    assert.equal(outcome.status, 'needs_confirmation');
    assert.equal((await confirmNutritionMatch({ userId: owner, outcomeId: outcome.outcomeId, foodId: profile })).id, profile);
    const body = { name, quantity: 100, unit: 'g', food_id: profile, nutrition_link_mode: 'selected', nutrition_outcome_id: outcome.outcomeId };
    assert.equal((await call(inventory.create, body, undefined, other)).status, 400);
    assert.equal((await call(inventory.create, { ...body, name: name + '-changed' })).status, 400);
    const selected = await call(inventory.create, body);
    assert.equal(selected.status, 201);
    assert.equal(selected.body.nutrition_link_status, 'selected');
    assert.equal(selected.body.food_source_url, 'https://example.test/nutrition');
    assert.equal((await call(inventory.create, body)).status, 400);
    const legacyId = randomUUID();
    await client.query(`INSERT INTO inventory_items (id, user_id, name, quantity, unit, food_id) VALUES ($1, $2, $3, 100, 'g', $4)`, [legacyId, owner, name, profile]);
    const before = (await client.query('SELECT to_jsonb(i) AS value FROM inventory_items i WHERE id = $1', [legacyId])).rows[0].value;
    const updated = await call(inventory.update, { name, quantity: 200, unit: 'g', food_id: profile }, selected.body.id);
    assert.equal(updated.body.nutrition_link_status, 'selected');
    const listed = await call(inventory.list);
    assert.equal(listed.body.find((item) => item.id === legacyId).nutrition_link_status, 'needs_confirmation');
    assert.deepEqual((await client.query('SELECT to_jsonb(i) AS value FROM inventory_items i WHERE id = $1', [legacyId])).rows[0].value, before);
    const none = await call(inventory.create, { name: name + '-verified', quantity: 100, unit: 'g', nutrition_link_mode: 'none' });
    const editedNone = await call(inventory.update, { name: name + '-verified', quantity: 200, unit: 'g' }, none.body.id);
    assert.equal(editedNone.body.food_id, null);
    const plan = (inventoryId) => ({ plan_date: '2026-12-24', meal_slot: 'lunch', meals: [{ name: 'Fixture meal',
      ingredients: [{ inventoryId, quantity: 50, unit: 'g' }], steps: ['Cook.'] }] });
    for (const item of [none.body.id, legacyId]) {
      const rejected = await call(meals.create, { ...plan(item), total_kcal: 0 });
      assert.equal(rejected.status, 400);
      assert.equal((await client.query('SELECT count(*)::int AS n FROM meal_plans WHERE user_id = $1', [owner])).rows[0].n, 0);
    }
    const saved = await call(meals.create, plan(selected.body.id));
    assert.equal(saved.status, 201);
    assert.equal(Number(saved.body.total_kcal), 50);
    assert.equal(saved.body.meals[0].energySnapshot, 50);
    const trust = (await client.query('SELECT validation_status, requires_inventory_confirmation FROM foods WHERE id = $1', [profile])).rows[0];
    assert.deepEqual(trust, { validation_status: 'reference_only', requires_inventory_confirmation: true });
  } finally {
    try {
      await client.query('ROLLBACK');
      const remaining = await client.query(`SELECT
        (SELECT count(*) FROM users WHERE id IN ($1, $2))::int AS users,
        (SELECT count(*) FROM foods WHERE id IN ($3, $4))::int AS foods,
        (SELECT count(*) FROM inventory_items WHERE user_id IN ($1, $2))::int AS items,
        (SELECT count(*) FROM meal_plans WHERE user_id IN ($1, $2))::int AS plans`, [owner, other, profile, verified]);
      assert.deepEqual(remaining.rows[0], { users: 0, foods: 0, items: 0, plans: 0 });
    } finally {
      t.mock.restoreAll(); client.release(); await db.end();
    }
  }
});
