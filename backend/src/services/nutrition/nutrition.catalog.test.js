import assert from 'node:assert/strict';
import test from 'node:test';
import catalog from '../../data/nutrition_catalog_v2.json' with { type: 'json' };

process.env.DATABASE_URL ??= 'postgresql://127.0.0.1/not_connected_catalog_test';
const { pool } = await import('../../db/pool.js');
const { resolveNutrition } = await import('./nutrition-lookup.service.js');

test('staged catalog is informative only, never an outcome UUID candidate or fabricated kcal', async (t) => {
  const record = catalog[0];
  let saved;
  t.mock.method(pool, 'query', async (sql, params) => {
    if (sql.includes('SELECT DISTINCT')) return { rows: [] };
    if (sql.includes('INSERT INTO nutrition_match_outcomes')) { saved = params; return { rows: [{ id: 'outcome' }] }; }
    throw new Error(`Unexpected query: ${sql}`);
  });
  const result = await resolveNutrition({ userId: 'owner', query: record.description });
  assert.equal(result.status, 'no_match');
  assert.deepEqual(result.candidates, []);
  assert.equal(result.catalogCandidates.some((candidate) => candidate.id === record.id), true);
  assert.equal(result.catalogCandidates.every((candidate) => candidate.catalog_only && candidate.energy_kcal_per_100g === null), true);
  assert.equal(saved[5], null);
  assert.deepEqual(JSON.parse(saved[6]), []);
});

test('verified DB profile with the same source ID is not repeated in staged catalog candidates', async (t) => {
  const record = catalog[0];
  t.mock.method(pool, 'query', async (sql) => {
    if (sql.includes('SELECT DISTINCT')) return { rows: [{ id: 'db-uuid', description: record.description,
      source_id: record.id, source: record.source, source_version: 'test', food_state: 'raw',
      base_quantity: 100, base_unit: 'g', energy_kcal_per_100g: 100, validation_status: 'validated', requires_inventory_confirmation: false }] };
    if (sql.includes('INSERT INTO nutrition_match_outcomes')) return { rows: [{ id: 'outcome' }] };
    throw new Error(`Unexpected query: ${sql}`);
  });
  const result = await resolveNutrition({ userId: 'owner', query: record.description });
  assert.equal(result.candidates[0].id, 'db-uuid');
  assert.equal(result.catalogCandidates.some((candidate) => candidate.id === record.id), false);
});
