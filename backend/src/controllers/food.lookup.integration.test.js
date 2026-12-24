import assert from 'node:assert/strict';
import test from 'node:test';
import pg from 'pg';
import crypto from 'node:crypto';

const databaseUrl = process.env.TEST_DATABASE_URL || process.env.DATABASE_URL;
const shouldRun = process.env.RUN_DB_INTEGRATION_TESTS === '1' && Boolean(databaseUrl);

test('G5 integration: findLocalExactNutritionFood khop alias/ten chuan hoa va bo qua ban ghi khong lien quan', { skip: !shouldRun && 'Set RUN_DB_INTEGRATION_TESTS=1 va TEST_DATABASE_URL/DATABASE_URL de chay' }, async () => {
  process.env.DATABASE_URL ??= databaseUrl;
  const { findLocalExactNutritionFood } = await import('./food.controller.js');

  const pool = new pg.Pool({ connectionString: databaseUrl, max: 1 });
  const suffix = `${Date.now()}_${Math.random().toString(16).slice(2, 8)}`;
  const foodId = crypto.randomUUID();
  const otherId = crypto.randomUUID();
  const aliasId = crypto.randomUUID();
  const name = `Thit heo nac G5 ${suffix}`;
  const otherName = `Thuc pham khac G5 ${suffix}`;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(
      `INSERT INTO foods (id, description, energy_kcal_per_100g, source, source_version, source_id, source_url, source_locator, food_state, validation_status, requires_inventory_confirmation)
       VALUES ($1::uuid, $2, 111, 'TEST_G5', 'test', $1::text, 'https://example.test/nutrition', 'fixture row', 'raw', 'validated', FALSE), ($3::uuid, $4, 222, 'TEST_G5', 'test', $3::text, 'https://example.test/nutrition', 'fixture row', 'raw', 'validated', FALSE)`,
      [foodId, name, otherId, otherName],
    );
    await client.query(
      `INSERT INTO food_aliases (id, food_id, alias, normalized_alias, alias_kind)
       VALUES ($1, $2, $3, $4, 'synonym')`,
      [aliasId, foodId, 'Thit nac heo', 'thit nac heo'],
    );

    const foundByAlias = await findLocalExactNutritionFood(client, '  THIT NAC HEO  ');
    assert.equal(foundByAlias?.id, foodId);

    const foundByName = await findLocalExactNutritionFood(client, name.toLowerCase());
    assert.equal(foundByName?.id, foodId);

    const notFound = await findLocalExactNutritionFood(client, `khong ton tai ${suffix}`);
    assert.equal(notFound, null);

    await client.query('ROLLBACK');
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
});
