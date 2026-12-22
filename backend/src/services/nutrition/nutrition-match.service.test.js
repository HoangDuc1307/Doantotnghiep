import assert from 'node:assert/strict';
import test from 'node:test';
import { decideNutritionMatch } from './nutrition-match.service.js';

const base = { id: 'f1', description: 'Sữa tươi', food_state: null, validation_status: 'validated', requires_inventory_confirmation: false, energy_kcal_per_100g: 60 };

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
