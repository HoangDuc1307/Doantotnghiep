import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { createHash } from 'node:crypto';
import { parseCsv, parseNutritionReference, parseNutritionCatalogV2, buildImportReport } from './import-pwa-nutrition-reference.js';

const text = await readFile(new URL('../../docs/PWA_Nutrition_Catalog_V2.csv', import.meta.url), 'utf8');
const manifest = JSON.parse(await readFile(new URL('../../docs/PWA_Nutrition_Catalog_V2.manifest.json', import.meta.url), 'utf8'));

test('V2 preserves all 164 source identities while quarantining ambiguous ENERGY', () => {
  const records = parseNutritionCatalogV2(text, manifest);
  assert.equal(records.length, 164);
  assert.equal(new Set(records.map((record) => record.id)).size, 164);
  assert.equal(manifest.published_index_count, 162);
  assert.equal(records.filter((record) => record.energy !== null).length, 0);
  assert.ok(records.every((record) => record.requiresInventoryConfirmation && JSON.parse(record.qualityFlags).includes('energy_unit_unresolved')));
  assert.ok(records.some((record) => record.sourceCode.length === 5));
  assert.equal(records[0].sourceSha256, 'b0a5ca117dc831ade88b34b6ff998ec885468070c95c3b1ed2aefaf78f77432f');
});

test('catalog metadata remains searchable without exposing raw ENERGY as kcal', async () => {
  const runtime = JSON.parse(await readFile(new URL('../src/data/nutrition_catalog_v2.json', import.meta.url), 'utf8'));
  const records = parseNutritionCatalogV2(text, manifest);
  assert.equal(runtime.length, records.length);
  assert.deepEqual(runtime.map((entry) => entry.id), records.map((entry) => entry.id));
  assert.deepEqual(runtime.map((entry) => [entry.description, entry.food_state, entry.source_url, entry.source_locator]),
    records.map((entry) => [entry.description, entry.foodState, entry.sourceUrl, entry.sourceLocator]));
  assert.ok(runtime.every((entry) => entry.catalog_only && entry.energy_kcal_per_100g === null && entry.source_url && entry.source_locator));
});

test('V2 rejects modified data or manifest and V1 keeps the 28-row boundary', () => {
  assert.throws(() => parseNutritionCatalogV2(text.replace('Gạo nếp cái', 'Changed'), manifest), /checksum/);
  assert.throws(() => parseNutritionCatalogV2(text, { ...manifest, expected_records: 163 }), /163/);
  assert.throws(() => parseNutritionCatalogV2(text, { ...manifest, importable_energy_records: 164 }), /năng lượng/);
  assert.throws(() => parseNutritionReference(text), /28/);
  const altered = text.replace(',100,g,,', ',100,g,345.9,');
  assert.throws(() => parseNutritionCatalogV2(altered, { ...manifest, csv_sha256: createHash('sha256').update(altered).digest('hex') }), /cách ly/);
});

test('dry-run report never proposes an update from quarantined energy', () => {
  const records = parseNutritionCatalogV2(text, manifest);
  const existing = [{ id: 'keep-uuid', source: records[0].source, source_code: records[0].sourceCode, energy_kcal_per_100g: 123 }];
  const report = buildImportReport(records, existing);
  assert.equal(report.importable, 0);
  assert.equal(report.quarantined, 164);
  assert.deepEqual(report.inserts, []);
  assert.deepEqual(report.updates, []);
  assert.deepEqual(report.existingQuarantined, [{ sourceId: records[0].id, id: 'keep-uuid' }]);
  assert.equal(existing[0].energy_kcal_per_100g, 123);
});

test('V1 import diff reports changes without altering existing identity', async () => {
  const records = parseNutritionReference(await readFile(new URL('../../docs/PWA_Nutrition_Reference_V1_28.csv', import.meta.url), 'utf8'));
  const row = records.find((record) => record.source === 'Vietnamese Food Composition Table');
  const existing = [{ id: 'keep-existing-id', source: row.source, source_code: row.sourceCode, description: row.description, energy_kcal_per_100g: 0 }];
  const report = buildImportReport(records, existing);
  assert.equal(report.importable, 9);
  assert.equal(report.quarantined, 19);
  assert.equal(report.inserts.length, 8);
  assert.deepEqual(report.updates, [{ sourceId: row.id, id: 'keep-existing-id' }]);
  assert.equal(existing[0].id, 'keep-existing-id');
});

test('losing advisory flags cannot promote the known ambiguous source snapshot', async () => {
  const original = await readFile(new URL('../../docs/PWA_Nutrition_Reference_V1_28.csv', import.meta.url), 'utf8');
  const records = parseNutritionReference(original);
  assert.equal(buildImportReport(records.map((record) => ({ ...record, qualityFlags: '[]' })), []).importable, 9);
  assert.equal(buildImportReport(records.map((record) => ({ ...record, qualityFlags: '[]', sourceSha256: record.sourceSha256.toUpperCase() })), []).importable, 9);
  const rows = parseCsv(original);
  const index = rows[0].indexOf('quality_flags');
  const withoutFlags = rows.map((row) => row.filter((_, column) => column !== index)
    .map((value) => `"${value.replace(/"/g, '""')}"`).join(',')).join('\n');
  assert.throws(() => parseNutritionReference(withoutFlags), /quality_flags/);
});

test('import diff reports a changed source locator, not unchanged nutritional values', async () => {
  const records = parseNutritionReference(await readFile(new URL('../../docs/PWA_Nutrition_Reference_V1_28.csv', import.meta.url), 'utf8'));
  const row = records.find((record) => record.source === 'Vietnamese Food Composition Table');
  const existing = {
    id: 'keep-existing-id', source: row.source, source_code: row.sourceCode, source_id: row.id,
    description: row.description, normalized_name: row.normalizedName, name_en: row.nameEn, food_kind: 'ingredient',
    food_state: row.foodState, state_basis: row.stateBasis, base_quantity: row.baseQuantity, base_unit: row.baseUnit,
    energy_kcal_per_100g: row.energy, protein_g_per_100g: row.protein, lipid_g_per_100g: row.lipid,
    carbohydrate_g_per_100g: row.carbohydrate, crude_fiber_g_per_100g: row.crudeFiber,
    dietary_fiber_g_per_100g: row.dietaryFiber, sodium_mg_per_100g: row.sodium,
    source_sha256: row.sourceSha256, source_version: row.sourceVersion, source_url: row.sourceUrl,
    source_locator: row.sourceLocator, quality_flags: row.qualityFlags, nutrition_source_id: row.nutritionSourceId,
    validation_status: 'reference_only', requires_inventory_confirmation: row.requiresInventoryConfirmation, record_use: row.recordUse,
  };
  assert.equal(buildImportReport([row], [existing]).unchanged.length, 1);
  assert.equal(buildImportReport([row], [{ ...existing, source_locator: 'wrong locator' }]).updates.length, 1);
});
