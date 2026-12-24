import assert from 'node:assert/strict';
import test from 'node:test';
import { decideNutritionMatch } from './nutrition-match.service.js';

const base = { id: 'f1', description: 'Sữa tươi', food_state: 'raw', validation_status: 'validated', requires_inventory_confirmation: false, energy_kcal_per_100g: 60,
  base_quantity: 100, base_unit: 'g', source: 'TEST', source_id: 'milk', source_version: '1', source_url: 'https://example.test/nutrition', source_locator: 'fixture row', quality_flags: '' };

test('M4: barcode-only (empty query) with one validated candidate should not be no_match', () => {
  const result = decideNutritionMatch({ inputName: '', requestedState: null, candidates: [base] });
  assert.notEqual(result.outcome, 'no_match');
  assert.equal(result.outcome, 'auto_match');
  assert.equal(result.candidate.id, 'f1');
});

test('M4: barcode-only with multiple candidates returns needs_confirmation', () => {
  const result = decideNutritionMatch({ inputName: '', requestedState: null, candidates: [base, { ...base, id: 'f2', description: 'Sữa tươi khô' }] });
  assert.equal(result.outcome, 'needs_confirmation');
  assert.equal(result.candidates.length, 2);
});

test('empty query and no candidates is still no_match', () => {
  const result = decideNutritionMatch({ inputName: '', requestedState: null, candidates: [] });
  assert.equal(result.outcome, 'no_match');
});

test('broad ingredient name never auto-selects even one validated profile', () => {
  assert.equal(decideNutritionMatch({ inputName: 'trứng', candidates: [{ ...base, description: 'Trứng gà' }] }).outcome, 'needs_confirmation');
});

test('raw/cooked/cut mismatch cannot auto-link a unique candidate', () => {
  for (const [inputName, description] of [['cơm', 'Gạo tẻ máy'], ['ba chỉ', 'Thịt lợn nạc'], ['ức gà', 'Thịt gà thịt và da sống, không tính xương']]) {
    assert.equal(decideNutritionMatch({ inputName, candidates: [{ ...base, description }] }).outcome, 'needs_confirmation');
  }
});

test('reference-only, unresolved kcal units and missing trust never auto-link', () => {
  for (const change of [{ validation_status: 'reference_only' }, { quality_flags: 'energy_unit_unresolved' }, { quality_flags: 'energy_metadata_unit_erratum_interpreted_not_official' }, { source: null }, { base_unit: null }, { requires_inventory_confirmation: undefined }]) {
    assert.equal(decideNutritionMatch({ inputName: base.description, candidates: [{ ...base, ...change }] }).outcome, 'needs_confirmation');
  }
});

test('exact verified profile is eligible, safe synonym respects state and uniqueness', () => {
  assert.equal(decideNutritionMatch({ inputName: base.description, candidates: [base] }).outcome, 'auto_match');
  const egg = { ...base, description: 'Trứng gà' };
  assert.equal(decideNutritionMatch({ inputName: 'hột gà', candidates: [egg] }).outcome, 'auto_match');
  assert.equal(decideNutritionMatch({ inputName: 'hột gà', requestedState: 'cooked', candidates: [egg] }).outcome, 'needs_confirmation');
  assert.equal(decideNutritionMatch({ inputName: 'hột gà', candidates: [egg, { ...egg, id: 'f2' }] }).outcome, 'needs_confirmation');
});

test('source-not-verified flags and missing provenance cannot auto-link', () => {
  for (const change of [{ quality_flags: ['source_not_verified'] }, { source_url: null }, { source_locator: '' }, { source_version: true }, { source_id: true }, { food_state: null }]) {
    assert.equal(decideNutritionMatch({ inputName: base.description, candidates: [{ ...base, ...change }] }).outcome, 'needs_confirmation');
  }
});

test('review quality flags always require a choice without making selected energy unusable', async () => {
  const { canAutoLinkNutrition, hasUsableNutrition } = await import('./nutrition-match.service.js');
  for (const quality_flags of ['source_needs_review', ['source_needs_review'], 'energy_per_100g']) {
    const food = { ...base, quality_flags };
    assert.equal(canAutoLinkNutrition(base.description, food), false);
    assert.equal(hasUsableNutrition(food), true);
  }
});

test('known ambiguous SMILING snapshot stays unusable even if flags disappear and a user confirms', async () => {
  const { hasUsableNutrition, inventoryNutritionMetadata } = await import('./nutrition-match.service.js');
  process.env.DATABASE_URL ??= 'postgresql://127.0.0.1/not_connected_match_test';
  const { toCandidate } = await import('./nutrition-lookup.service.js');
  const hash = 'b0a5ca117dc831ade88b34b6ff998ec885468070c95c3b1ed2aefaf78f77432f';
  for (const source_sha256 of [hash, hash.toUpperCase()]) for (const quality_flags of [undefined, '', [], '[]']) {
    const food = { ...base, source_sha256, quality_flags };
    assert.equal(hasUsableNutrition(food), false);
    assert.equal(toCandidate(food).energy_kcal_per_100g, null);
    const status = inventoryNutritionMetadata({ id: 'item', name: base.description, food_id: food.id, nutrition_food: food,
      nutrition_proof: { inventory_item_id: 'item', linked_input_name: base.description.toLowerCase() } });
    assert.equal(status.nutrition_link_status, 'unusable');
  }
});

test('auto matching treats all empty flag representations equally and rejects unknown food states', () => {
  for (const quality_flags of [[], '[]', ' [ ] ', '', ' ', null, undefined]) {
    assert.equal(decideNutritionMatch({ inputName: base.description, candidates: [{ ...base, quality_flags }] }).outcome, 'auto_match');
  }
  for (const food_state of ['unknown', 'not_stated', ' UNKNOWN ', 'not_explicitly_specified', '', null]) {
    assert.equal(decideNutritionMatch({ inputName: base.description, candidates: [{ ...base, food_state }] }).outcome, 'needs_confirmation');
  }
});
