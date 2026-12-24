const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

function setup(result) {
  const exports = {};
  const core = { Component: () => (value) => value, Input: () => () => {}, Output: () => () => {}, EventEmitter: class { emit(value) { this.value = value; } } };
  const expiry = {};
  vm.runInNewContext(ts.transpileModule(fs.readFileSync(__dirname + '/../../core/services/inventory-expiry.ts', 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText, { exports: expiry });
  vm.runInNewContext(ts.transpileModule(fs.readFileSync(__dirname + '/dashboard.component.ts', 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, experimentalDecorators: true },
  }).outputText, { exports, require: (name) => name.endsWith('/inventory-expiry') ? expiry : core, MouseEvent: class {} });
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

test('use-soon list excludes expired, empty and undated food and orders by expiry', () => {
  const { component } = setup(result);
  const today = new Date();
  const date = (offset) => {
    const day = new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset);
    return `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;
  };
  component.items = [
    { id: 'later', quantity: 1, expiry_date: date(3) },
    { id: 'old', quantity: 1, expiry_date: date(-1) },
    { id: 'today', quantity: 1, expiry_date: date(0) },
    { id: 'empty', quantity: 0, expiry_date: date(1) },
    { id: 'undated', quantity: 1, expiry_date: null },
    { id: 'far', quantity: 1, expiry_date: date(4) },
  ];
  assert.equal(component.urgentCount, 2);
  assert.equal(component.expiredCount, 1);
  assert.equal(component.availableCount, 4);
  assert.deepEqual(Array.from(component.urgentItems, (item) => item.id), ['today', 'later']);
  component.items = component.items.filter((item) => ['old', 'empty'].includes(item.id));
  assert.equal(component.availableCount, 0);
});

test('dashboard inventory actions identify the requested expiry filter', () => {
  const { component } = setup(result);
  component.openInventory('soon');
  assert.equal(component.inventoryRequested.value.filter, 'soon');
  component.openInventory();
  assert.equal(component.inventoryRequested.value.filter, 'all');
});
