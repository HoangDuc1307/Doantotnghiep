const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

function setup() {
  const exports = {};
  const decorator = () => () => {};
  const core = { Component: () => (value) => value, ViewChild: decorator, Input: decorator, Output: decorator, HostListener: decorator, EventEmitter: class { emit() {} } };
  vm.runInNewContext(ts.transpileModule(fs.readFileSync(__dirname + '/inventory.component.ts', 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, experimentalDecorators: true },
  }).outputText, { exports, Error, URL, require: () => core, document: { activeElement: null, querySelector: () => null, getElementById: () => null }, HTMLElement: class {}, requestAnimationFrame: () => {}, window: { clearTimeout() {} } });
  const confirmed = [];
  const saved = [];
  const inventory = {
    getToken: () => 'session-a',
    resolveNutrition: async () => ({ outcomeId: 'outcome', status: 'auto_match', candidates: [food] }),
    confirmNutrition: async (outcome, id) => { confirmed.push({ outcome, id }); return food; },
    create: async (payload) => { saved.push(payload); return { id: 'saved', ...payload }; },
    update: async (id, payload) => { saved.push(payload); return { id, ...payload }; },
  };
  const component = new exports.InventoryComponent(inventory, { markForCheck() {} });
  component.openCreate();
  component.form.name = 'Ngò rí'; component.form.unit = 'g';
  return { component, inventory, confirmed, saved };
}
const food = { id: 'food', description: 'Rau mùi', energy_kcal_per_100g: 23, food_state: 'raw', source: 'VN2007', source_id: 'vn-01', source_version: '2007', source_url: 'https://example.org/vn2007', source_locator: 'Table 1', base_quantity: 100, base_unit: 'g', validation_status: 'validated', requires_inventory_confirmation: false };
const event = { preventDefault() {} };

test('unique validated match auto-confirms, retains proof and user name when saving', async () => {
  const { component, confirmed, saved } = setup();
  await component.searchNutrition();
  assert.equal(confirmed.length, 1);
  assert.equal(component.selectedNutrition.source, 'VN2007');
  component.form.quantity = '200';
  await component.saveItem(event);
  assert.equal(saved[0].name, 'Ngò rí');
  assert.equal(saved[0].nutrition_link_mode, 'selected');
  assert.equal(saved[0].nutrition_outcome_id, 'outcome');
  assert.equal(saved[0].food_id, food.id);
});

test('inventory labels describe link state without claiming verified kcal from food_id', () => {
  const { component } = setup();
  const linked = { food_id: 'food', nutrition_link_status: 'selected', food_validation_status: 'validated', food_energy_kcal_per_100g: 0 };
  assert.equal(component.nutritionLinkLabel(linked), 'Đã liên kết');
  for (const status of ['needs_confirmation', 'unusable', undefined]) {
    assert.equal(component.nutritionLinkLabel({ ...linked, nutrition_link_status: status }), 'Cần kiểm tra liên kết');
  }
  assert.equal(component.nutritionLinkLabel({ ...linked, food_energy_kcal_per_100g: null }), 'Chưa đủ dữ liệu calo');
  assert.equal(component.nutritionLinkLabel({ ...linked, food_energy_kcal_per_100g: -1 }), 'Chưa đủ dữ liệu calo');
  assert.equal(component.nutritionLinkLabel({ ...linked, food_energy_unit_unresolved: true }), 'Chưa đủ dữ liệu calo');
  assert.equal(component.nutritionLinkLabel({ ...linked, food_validation_status: 'reference' }), 'Chưa đủ dữ liệu calo');
  assert.equal(component.nutritionLinkLabel({ ...linked, food_quality_flags: ['energy_unit_unresolved'] }), 'Chưa đủ dữ liệu calo');
  assert.equal(component.nutritionLinkLabel({ ...linked, unit: 'quả' }), 'Đã liên kết');
  assert.equal(component.nutritionLinkLabel({ food_id: null }), '');
});

test('reference, flagged, missing-energy and multiple matches require explicit choice', async () => {
  for (const candidates of [[{ ...food, validation_status: 'reference' }], [{ ...food, requires_inventory_confirmation: true }], [{ ...food, energy_kcal_per_100g: null }], [{ ...food, energy_unit_unresolved: true }], [{ ...food, quality_flags: ['energy_unit_unresolved'] }], [{ ...food, source_version: null }], [{ ...food, quality_flags: ['source_needs_review'] }], [food, { ...food, id: 'second' }]]) {
    const { component, inventory, confirmed } = setup();
    inventory.resolveNutrition = async () => ({ outcomeId: 'outcome', status: 'auto_match', candidates });
    await component.searchNutrition();
    assert.equal(confirmed.length, 0);
    assert.equal(component.form.food_id, null);
    assert.equal(component.nutritionResults.length, candidates.length);
  }
});

test('manual choice retains reference metadata without claiming verified energy', async () => {
  const { component, inventory, saved } = setup();
  const reference = { ...food, validation_status: 'reference', energy_kcal_per_100g: null, energy_unit_unresolved: true };
  inventory.resolveNutrition = async () => ({ outcomeId: 'manual-proof', status: 'needs_confirmation', candidates: [reference] });
  inventory.confirmNutrition = async () => reference;
  await component.searchNutrition();
  await component.selectNutrition(reference);
  assert.equal(component.selectedNutrition.validation_status, 'reference');
  assert.equal(component.nutritionEnergyAvailable(reference), false);
  await component.saveItem(event);
  assert.equal(saved[0].nutrition_outcome_id, 'manual-proof');
  assert.equal(saved[0].name, 'Ngò rí');
});

test('clear explicitly saves none; rename removes old selection and proof', async () => {
  const { component, saved } = setup();
  await component.searchNutrition();
  component.clearNutrition();
  await component.saveItem(event);
  assert.equal(saved[0].nutrition_link_mode, 'none');
  assert.equal(saved[0].food_id, null);
  assert.equal(saved[0].nutrition_outcome_id, undefined);
  component.openCreate(); component.form.name = 'Ngò rí';
  await component.searchNutrition();
  component.form.name = 'Trứng'; component.onFoodNameChange();
  assert.equal(component.form.food_id, null);
  assert.equal(component.selectedNutrition, null);
  assert.equal(component.confirmedNutritionOutcomeId, '');
});

test('no-match and lookup errors still allow free-text inventory', async () => {
  for (const failing of [false, true]) {
    const { component, inventory, saved } = setup();
    inventory.resolveNutrition = async () => { if (failing) throw new Error('Unavailable'); return { outcomeId: 'none', status: 'no_match', candidates: [] }; };
    await component.searchNutrition();
    await component.saveItem(event);
    assert.equal(saved.length, 1);
    assert.equal(saved[0].food_id, null);
  }
});

test('late lookup after rename, dialog reopen or token change cannot confirm or select', async () => {
  for (const change of ['rename', 'dialog', 'session']) {
    const { component, inventory, confirmed } = setup();
    let finish;
    inventory.resolveNutrition = () => new Promise((resolve) => { finish = resolve; });
    const searching = component.searchNutrition();
    if (change === 'rename') { component.form.name = 'Trứng'; component.onFoodNameChange(); }
    if (change === 'dialog') { component.closeDialog(); component.openCreate(); component.form.name = 'Ngò rí'; }
    if (change === 'session') inventory.getToken = () => 'session-b';
    finish({ outcomeId: 'stale', status: 'auto_match', candidates: [food] });
    await searching;
    assert.equal(confirmed.length, 0);
    assert.equal(component.form.food_id, null);
  }
});

test('late confirmation cannot attach to renamed form and failed confirmation preserves input', async () => {
  const { component, inventory } = setup();
  let finish;
  inventory.confirmNutrition = () => new Promise((resolve) => { finish = resolve; });
  const searching = component.searchNutrition();
  await new Promise((resolve) => setImmediate(resolve));
  component.form.name = 'Trứng'; component.onFoodNameChange();
  finish(food); await searching;
  assert.equal(component.form.food_id, null);
  inventory.confirmNutrition = async () => { throw new Error('Confirmation rejected'); };
  await component.searchNutrition();
  assert.equal(component.form.name, 'Trứng');
  assert.match(component.nutritionError, /Confirmation rejected/);
});


test('manual candidate cannot be confirmed after the lookup session changes', async () => {
  const { component, inventory, confirmed } = setup();
  inventory.resolveNutrition = async () => ({ outcomeId: 'outcome', status: 'needs_confirmation', candidates: [food] });
  await component.searchNutrition();
  inventory.getToken = () => 'session-b';
  await component.selectNutrition(food);
  assert.equal(confirmed.length, 0);
  assert.equal(component.form.food_id, null);
});

test('new lookup generation wins even when an earlier response arrives last', async () => {
  const { component, inventory } = setup();
  let finish;
  inventory.resolveNutrition = () => new Promise((resolve) => { finish = resolve; });
  const old = component.searchNutrition();
  component.form.name = 'Trứng'; component.onFoodNameChange();
  inventory.resolveNutrition = async () => ({ outcomeId: 'fresh', status: 'needs_confirmation', candidates: [{ ...food, id: 'fresh' }] });
  await component.searchNutrition();
  finish({ outcomeId: 'old', status: 'needs_confirmation', candidates: [food] });
  await old;
  assert.equal(component.nutritionOutcomeId, 'fresh');
  assert.equal(component.nutritionResults[0].id, 'fresh');
});

test('state is sent to lookup; changing quantity keeps proof and rename clears it', async () => {
  const { component, inventory } = setup();
  let request;
  inventory.resolveNutrition = async (input) => { request = input; return { outcomeId: 'outcome', status: 'auto_match', candidates: [food] }; };
  component.nutritionFoodState = 'raw';
  await component.searchNutrition();
  component.form.quantity = '2';
  component.clearFieldError('quantity');
  assert.equal(request.food_state, 'raw');
  assert.equal(component.confirmedNutritionOutcomeId, 'outcome');
  component.onNutritionStateChange();
  assert.equal(component.confirmedNutritionOutcomeId, '');
  assert.equal(component.form.food_id, null);
});

test('save waits for confirmation and failed confirmation keeps candidate and inputs', async () => {
  const { component, inventory, saved } = setup();
  let reject;
  inventory.confirmNutrition = () => new Promise((resolve, fail) => { reject = fail; });
  const searching = component.searchNutrition();
  await new Promise((resolve) => setImmediate(resolve));
  await component.saveItem(event);
  assert.equal(saved.length, 0);
  reject(new Error('Try again')); await searching;
  assert.equal(component.form.name, 'Ngò rí');
  assert.equal(component.nutritionResults[0].id, 'food');
  assert.equal(component.form.food_id, null);
});

test('zero kcal remains displayable while unresolved and null energy do not', () => {
  const { component } = setup();
  assert.equal(component.nutritionEnergyAvailable({ ...food, energy_kcal_per_100g: 0 }), true);
  assert.equal(component.nutritionEnergyAvailable({ ...food, energy_kcal_per_100g: null }), false);
  assert.equal(component.nutritionEnergyAvailable({ ...food, energy_unit_unresolved: true }), false);
});


test('existing barcode caller retains the same selection proof and never renames user input', async () => {
  const { component, saved } = setup();
  await component.resolveBarcode('12345678');
  await component.saveItem(event);
  assert.equal(saved[0].nutrition_link_mode, 'selected');
  assert.equal(saved[0].nutrition_outcome_id, 'outcome');
  assert.equal(saved[0].name, 'Ngò rí');
});

test('quantity-only edits retain an existing link without inventing a selection outcome', async () => {
  const { component, saved } = setup();
  component.openEdit({ id: 'existing', name: 'Ngò rí', quantity: 2, unit: 'g', food_id: food.id, food_description: food.description, food_link_status: 'needs_confirmation', food_source: 'VN2007', food_validation_status: 'reference' });
  assert.equal(component.selectedNutrition.source, 'VN2007');
  component.form.quantity = '3';
  await component.saveItem(event);
  assert.equal(saved[0].food_id, food.id);
  assert.equal(saved[0].nutrition_outcome_id, undefined);
  assert.equal(saved[0].nutrition_link_mode, undefined);
});


test('confirmed proof cannot be saved by a changed session', async () => {
  const { component, inventory, saved } = setup();
  await component.searchNutrition();
  inventory.getToken = () => 'session-b';
  await component.saveItem(event);
  assert.equal(saved.length, 0);
  assert.match(component.formError, /Phiên/);
});


test('staged catalog entries are informational, never confirmed and save only free text', async () => {
  const { component, inventory, confirmed, saved } = setup();
  const staged = { ...food, id: 'source-162', source_id: 'source-162', catalog_only: true, energy_kcal_per_100g: null, energy_unit_unresolved: true };
  inventory.resolveNutrition = async () => ({ outcomeId: 'outcome', status: 'no_match', candidates: [], catalogCandidates: [staged] });
  await component.searchNutrition();
  assert.equal(component.nutritionResults.length, 0);
  assert.equal(component.nutritionCatalogResults.length, 1);
  await component.selectNutrition(staged);
  assert.equal(confirmed.length, 0);
  component.clearNutrition();
  await component.saveItem(event);
  assert.equal(saved[0].food_id, null);
  assert.equal(saved[0].nutrition_link_mode, 'none');
});

test('catalog-only marker cannot auto-confirm even if sent in normal candidates', async () => {
  const { component, inventory, confirmed } = setup();
  inventory.resolveNutrition = async () => ({ outcomeId: 'outcome', status: 'auto_match', candidates: [{ ...food, catalog_only: true }] });
  await component.searchNutrition();
  assert.equal(confirmed.length, 0);
  assert.equal(component.form.food_id, null);
  assert.equal(component.nutritionResults.length, 0);
});

test('database source matches suppress duplicate catalog entries but preserve other staged names', async () => {
  const { component, inventory } = setup();
  inventory.resolveNutrition = async () => ({ outcomeId: 'outcome', status: 'needs_confirmation', candidates: [food], catalogCandidates: [
    { ...food, id: 'staged-duplicate', catalog_only: true },
    { ...food, id: 'other', source_id: 'other', catalog_only: true },
  ] });
  await component.searchNutrition();
  assert.equal(component.nutritionResults.length, 1);
  assert.equal(component.nutritionCatalogResults.length, 1);
  assert.equal(component.nutritionCatalogResults[0].id, 'other');
});

test('new barcode lookup drops the previous selection even on no match or failure', async () => {
  for (const failing of [false, true]) {
    const { component, inventory } = setup();
    await component.searchNutrition();
    inventory.resolveNutrition = async () => {
      if (failing) throw new Error('Unavailable');
      return { outcomeId: 'none', status: 'no_match', candidates: [] };
    };
    await component.resolveBarcode('12345678');
    assert.equal(component.form.food_id, null);
    assert.equal(component.confirmedNutritionOutcomeId, '');
    assert.equal(component.form.name, 'Ngò rí');
  }
});

test('destroyed component ignores late lookup and confirmation responses', async () => {
  for (const phase of ['lookup', 'confirmation']) {
    const { component, inventory, confirmed } = setup();
    let finish;
    if (phase === 'lookup') inventory.resolveNutrition = () => new Promise((resolve) => { finish = resolve; });
    else inventory.confirmNutrition = () => new Promise((resolve) => { finish = resolve; });
    const searching = component.searchNutrition();
    await new Promise((resolve) => setImmediate(resolve));
    component.ngOnDestroy();
    finish(phase === 'lookup' ? { outcomeId: 'late', status: 'auto_match', candidates: [food] } : food);
    await searching;
    assert.equal(component.form.food_id, null);
    if (phase === 'lookup') assert.equal(confirmed.length, 0);
  }
});

test('unofficial energy interpretation is not displayable as verified kcal', () => {
  const { component } = setup();
  assert.equal(component.nutritionEnergyAvailable({ ...food, quality_flags: ['energy_metadata_unit_erratum_interpreted_not_official'] }), false);
});

test('auto-selection requires source URL and locator; attribution accepts only web URLs', async () => {
  for (const change of [{ source_url: null }, { source_locator: '' }]) {
    const { component, inventory, confirmed } = setup();
    inventory.resolveNutrition = async () => ({ outcomeId: 'outcome', status: 'auto_match', candidates: [{ ...food, ...change }] });
    await component.searchNutrition();
    assert.equal(confirmed.length, 0);
  }
  const { component } = setup();
  assert.equal(component.nutritionSourceUrl({ ...food, source_url: 'https://example.org/food' }), 'https://example.org/food');
  for (const source_url of ['javascript:alert(1)', 'data:text/html,example', '//example.org', 'https://']) {
    assert.equal(component.nutritionSourceUrl({ ...food, source_url }), null);
  }
});

test('state selector values preserve raw, cooked and no-filter lookup semantics', async () => {
  for (const state of ['raw', 'cooked', '']) {
    const { component, inventory } = setup();
    let request;
    inventory.resolveNutrition = async (input) => { request = input; return { outcomeId: 'state', status: 'needs_confirmation', candidates: [food] }; };
    component.nutritionFoodState = state;
    component.onNutritionStateChange();
    await component.searchNutrition();
    assert.equal(request.food_state, state || undefined);
  }
});

test('nutrition states use human labels and never expose internal state codes', () => {
  const { component } = setup();
  for (const [state, label] of [['raw', 'Sống'], ['cooked', 'Đã nấu'], ['fresh', 'Tươi'], ['unknown', 'Chưa xác định'], ['not_explicitly_specified', 'Nguồn chưa nêu rõ'], [null, 'Nguồn chưa nêu rõ'], ['unexpected_state', 'Chưa xác định']]) {
    assert.equal(component.nutritionStateLabel(state), label);
  }
});

test('quality notes explain the issue without displaying internal flags or JSON', () => {
  const { component } = setup();
  for (const quality_flags of [['energy_unit_unresolved', 'carbohydrate_definition_inconsistent'], '["energy_unit_unresolved"]', ['source_not_verified'], ['unexpected_flag']]) {
    const label = component.nutritionQualityLabel({ ...food, quality_flags });
    assert.ok(label.length > 0);
    assert.doesNotMatch(label, /energy_unit|carbohydrate_definition|source_not_verified|unexpected_flag|[\[\]{}"]/);
  }
});

test('unknown source state requires explicit choice even for an otherwise validated match', async () => {
  const { component, inventory, confirmed } = setup();
  inventory.resolveNutrition = async () => ({ outcomeId: 'unknown-state', status: 'auto_match', candidates: [{ ...food, food_state: 'unknown' }] });
  await component.searchNutrition();
  assert.equal(confirmed.length, 0);
  assert.equal(component.form.food_id, null);
  assert.equal(component.nutritionResults.length, 1);
});
