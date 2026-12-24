import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import pg from 'pg';

const databaseUrl = process.env.TEST_DATABASE_URL || process.env.DATABASE_URL;
const enabled = process.env.RUN_DB_INTEGRATION_TESTS === '1' && Boolean(databaseUrl);

test('nutrition SQL resolves aliases and enforces outcome ownership on PostgreSQL', { skip: !enabled && 'Requires RUN_DB_INTEGRATION_TESTS=1 and a local test database' }, async (t) => {
  process.env.DATABASE_URL ??= databaseUrl;
  const { pool } = await import('../../db/pool.js');
  const { resolveNutrition, confirmNutritionMatch } = await import('./nutrition-lookup.service.js');
  const testPool = new pg.Pool({ connectionString: databaseUrl, max: 1 });
  const client = await testPool.connect();
  const owner = randomUUID();
  const other = randomUUID();
  const food = randomUUID();
  const name = `qa-nutrition-${food}`;
  const alias = `qa-alias-${food}`;
  let outcomeId;
  try {
    await client.query('BEGIN');
    await client.query(`INSERT INTO users (id, name, email, password_hash) VALUES
      ($1, 'Integration QA', $2, 'fixture-not-for-login'), ($3, 'Other QA', $4, 'fixture-not-for-login')`,
    [owner, `${owner}@example.test`, other, `${other}@example.test`]);
    await client.query(`INSERT INTO foods (id, description, normalized_name, energy_kcal_per_100g, source, source_version, source_id, source_url, source_locator, food_state, validation_status, requires_inventory_confirmation)
      VALUES ($1::uuid, $2, $2, 100, 'TEST_NUTRITION_SQL', 'test', $1::text, 'https://example.test/nutrition', 'fixture row', 'raw', 'validated', FALSE)`, [food, name]);
    await client.query("INSERT INTO food_aliases (food_id, alias, normalized_alias, alias_kind) VALUES ($1, $2, $2, 'synonym')", [food, alias]);
    // Only the transport is redirected: all service SQL executes on the real transaction.
    t.mock.method(pool, 'query', (sql, params) => client.query(sql, params));
    const match = await resolveNutrition({ userId: owner, query: alias.toUpperCase() });
    assert.equal(match.status, 'auto_match');
    assert.equal(match.externalLookupStatus, 'not_requested');
    assert.equal(match.candidates[0].id, food);
    outcomeId = match.outcomeId;
    assert.equal(typeof outcomeId, 'string');
    assert.equal(await confirmNutritionMatch({ userId: other, outcomeId, foodId: food }), null);
    assert.equal(await confirmNutritionMatch({ userId: owner, outcomeId, foodId: randomUUID() }), false);
    const before = await client.query('SELECT confirmed_food_id FROM nutrition_match_outcomes WHERE id = $1', [outcomeId]);
    assert.equal(before.rows[0].confirmed_food_id, null);
    assert.equal((await confirmNutritionMatch({ userId: owner, outcomeId, foodId: food })).id, food);
    const confirmed = await client.query('SELECT confirmed_food_id, confirmed_at FROM nutrition_match_outcomes WHERE id = $1', [outcomeId]);
    assert.equal(confirmed.rows[0].confirmed_food_id, food);
    assert.ok(confirmed.rows[0].confirmed_at);
    const broadName = 'qa-broad-' + food;
    const broadFood = randomUUID();
    await client.query(`INSERT INTO foods (id, description, normalized_name, energy_kcal_per_100g, source, source_version, source_id, source_url, source_locator, food_state, validation_status, requires_inventory_confirmation)
      VALUES ($1::uuid, $2, $2, 100, 'TEST_BROAD_SQL', 'test', $1::text, 'https://example.test/nutrition', 'fixture row', 'raw', 'validated', FALSE)`,
    [broadFood, broadName + ' specific raw cut']);
    const broad = await resolveNutrition({ userId: owner, query: broadName });
    assert.equal(broad.status, 'needs_confirmation');
    assert.equal(broad.candidates.some((candidate) => candidate.id === broadFood), true);
    const literalName = 'qa_literal_%_' + food + String.fromCharCode(92) + 'path';
    await client.query('INSERT INTO foods (description, normalized_name, energy_kcal_per_100g, source, source_version) VALUES ($1, $1, 100, $2, $3)', [literalName + ' raw cut', 'TEST_LITERAL', '1']);
    const literal = await resolveNutrition({ userId: owner, query: literalName });
    assert.equal(literal.candidates.some((candidate) => candidate.description === literalName + ' raw cut'), true);
    const capName = 'qa-cap-' + food;
    await client.query('INSERT INTO foods (description, normalized_name, energy_kcal_per_100g, source, source_version) SELECT $1 || n::text, $1 || n::text, 100, $2::text, $3::text FROM generate_series(1, 25) n', [capName, 'TEST_LITERAL', '1']);
    await client.query('INSERT INTO foods (description, normalized_name, energy_kcal_per_100g, source, source_version) VALUES ($1, $1, 100, $2, $3)', [capName, 'TEST_LITERAL', '1']);
    const capped = await resolveNutrition({ userId: owner, query: capName });
    assert.equal(capped.candidates.length, 20);
    assert.equal(capped.candidates[0].description, capName);
    for (const query of ['%', '_']) {
      const wildcard = await resolveNutrition({ userId: owner, query });
      assert.equal(wildcard.candidates.some((candidate) => candidate.id === food || candidate.id === broadFood), false);
    }
    const barcodeOnly = await resolveNutrition({ userId: owner, query: '', barcode: '0000000000000' });
    assert.equal(barcodeOnly.status, 'no_match');
    assert.deepEqual(barcodeOnly.candidates, []);
    const missing = await resolveNutrition({ userId: owner, query: `missing-${food}` });
    assert.equal(missing.status, 'no_match');
    assert.deepEqual(missing.candidates, []);
  } finally {
    try {
      await client.query('ROLLBACK');
      const leftovers = await client.query(`SELECT
        (SELECT count(*) FROM users WHERE id IN ($1, $2))::int AS users,
        (SELECT count(*) FROM foods WHERE id = $3)::int AS foods,
        (SELECT count(*) FROM nutrition_match_outcomes WHERE user_id IN ($1, $2))::int AS outcomes`, [owner, other, food]);
      assert.deepEqual(leftovers.rows[0], { users: 0, foods: 0, outcomes: 0 });
    } finally {
      t.mock.restoreAll();
      client.release();
      await testPool.end();
    }
  }
});
