const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

function load(file, require, DateType = Date) {
  const exports = {};
  vm.runInNewContext(ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, experimentalDecorators: true },
  }).outputText, { exports, require, Date: DateType });
  return exports;
}

function setup() {
  class FixedDate extends Date {
    constructor(...args) { super(...(args.length ? args : [2026, 11, 24, 12])); }
  }
  const expiry = load(__dirname + '/../../core/services/inventory-expiry.ts', () => {}, FixedDate);
  const decorator = () => () => {};
  const core = { Component: () => (value) => value, Input: decorator, Output: decorator,
    ViewChild: decorator, HostListener: decorator, EventEmitter: class { emit() {} } };
  const { InventoryComponent } = load(__dirname + '/inventory.component.ts',
    (name) => name.includes('inventory-expiry') ? expiry : core, FixedDate);
  let renderRequests = 0;
  return { component: new InventoryComponent({}, { markForCheck() { renderRequests++; } }), expiry,
    renderRequests: () => renderRequests };
}

function item(id, expiry_date, quantity = 1) {
  return { id, name: id, expiry_date, quantity, created_at: '2026-12-01', unit: 'g', food_id: null };
}

test('calendar expiry distinguishes past, today, three-day boundary, no date and invalid date', () => {
  const { expiry } = setup();
  for (const [value, expected] of [['2026-12-23', -1], ['2026-12-24', 0],
    ['2026-12-27', 3], ['2026-12-28', 4], [null, null], ['bad', null], ['2026-02-30', null], ['2026-13-01', null]]) {
    assert.equal(expiry.expiryDays(value), expected);
  }
  assert.equal(expiry.expiryDays('2026-12-24T00:00:00.000Z'), 0);
  assert.equal(expiry.expiryDays('2027-01-01', new Date(2026, 11, 31, 23, 59)), 1);
  assert.equal(expiry.expiryDays('2028-03-01', new Date(2028, 1, 28, 23, 59)), 2);
});

test('soon and expired filters exclude zero quantities and agree with their counts', () => {
  const { component } = setup();
  component.items = [item('past', '2026-12-23'), item('today', '2026-12-24'),
    item('third', '2026-12-27'), item('later', '2026-12-28'), item('unknown', null),
    item('empty', '2026-12-24', 0), item('emptyPast', '2026-12-23', 0)];
  component.applyExpiryFilter('soon');
  assert.deepEqual(Array.from(component.visibleItems, (entry) => entry.id).sort(), ['third', 'today']);
  assert.equal(component.urgentCount, 2);
  component.applyExpiryFilter('expired');
  assert.deepEqual(Array.from(component.visibleItems, (entry) => entry.id), ['past']);
  assert.equal(component.expiredCount, 1);
  component.applyExpiryFilter('all');
  assert.equal(component.visibleItems.length, 7);
});

test('opening the same filter again clears old search, expiry sort puts undated items last', () => {
  const { component } = setup();
  component.items = [item('undated', null), item('later', '2026-12-27'), item('today', '2026-12-24')];
  component.applyExpiryFilter('soon');
  component.query = 'later';
  assert.equal(component.visibleItems.length, 1);
  component.applyExpiryFilter('soon');
  assert.equal(component.query, '');
  assert.equal(component.visibleItems.length, 2);
  component.applyExpiryFilter('all');
  component.sortOrder = 'expiry';
  assert.deepEqual(Array.from(component.visibleItems, (entry) => entry.id), ['today', 'later', 'undated']);
});

test('externally applying a filter schedules rendering even when the filter value repeats', () => {
  const { component, renderRequests } = setup();
  component.applyExpiryFilter('soon');
  assert.equal(renderRequests(), 1);
  component.query = 'old search';
  component.applyExpiryFilter('soon');
  assert.equal(component.query, '');
  assert.equal(renderRequests(), 2);
});
