const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

function setup(result) {
  const exports = {};
  const core = { Component: () => (value) => value, Input: () => () => {}, Output: () => () => {}, EventEmitter: class { emit() {} } };
  vm.runInNewContext(ts.transpileModule(fs.readFileSync(__dirname + '/dashboard.component.ts', 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, experimentalDecorators: true },
  }).outputText, { exports, require: () => core });
  const saved = [];
  const component = new exports.DashboardComponent({
    suggestMeals: async () => result,
    saveMealPlan: async (...args) => { saved.push(args); return { id: 'plan' }; },
  }, { markForCheck() {} });
  component.selectedMealSlot = 'lunch';
  return { component, saved };
}
const result = { suggestion: 'Bữa trưa', confidence: 'estimated', totalKcal: 100, knownKcal: 100, targetKcal: 2000, budgetKcal: 700, differenceKcal: -600, unverifiedItems: [], meals: [{ name: 'Món', mealSlot: 'lunch', ingredients: [], steps: [] }] };

test('partial or missing totals cannot be saved even with an empty unverified list', async () => {
  for (const change of [{ confidence: 'partial', totalKcal: null }, { totalKcal: null }, { totalKcal: NaN }, { totalKcal: -1 }]) {
    const { component, saved } = setup({ ...result, ...change });
    await component.generateSuggestion();
    assert.equal(component.canSaveSuggestion, false);
    await component.saveSuggestion();
    assert.equal(saved.length, 0);
  }
});

test('complete estimated suggestion including real zero kcal can be saved', async () => {
  for (const totalKcal of [100, 0]) {
    const { component, saved } = setup({ ...result, totalKcal });
    await component.generateSuggestion();
    assert.equal(component.canSaveSuggestion, true);
    await component.saveSuggestion();
    assert.equal(saved.length, 1);
  }
});

test('partial summary presents known kcal without a difference against the target', async () => {
  const { component } = setup({ ...result, confidence: 'partial', totalKcal: null, unverifiedItems: [{ id: 'missing', name: 'Rau' }] });
  await component.generateSuggestion();
  assert.match(component.suggestionSummary, /100 kcal/);
  assert.match(component.suggestionSummary, /Rau/);
  assert.doesNotMatch(component.suggestionSummary, /chênh/);
  assert.equal(component.canSaveSuggestion, false);
});
