import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';

process.env.DATABASE_URL ??= 'postgresql://127.0.0.1/not_connected_inventory_test';
const { pool } = await import('../db/pool.js');
const inventory = await import('./inventory.controller.js');

function setup(t) {
  const user = randomUUID(), foodId = randomUUID(), outcomeId = randomUUID();
  const food = { id: foodId, description: 'Trứng gà', normalized_name: 'trứng gà', food_state: 'raw',
    source: 'TEST_REFERENCE', source_id: 'test:egg', source_version: '1', source_url: 'https://example.test/nutrition', source_locator: 'fixture row', base_quantity: 100, base_unit: 'g',
    energy_kcal_per_100g: '150', validation_status: 'reference_only', requires_inventory_confirmation: true, quality_flags: '' };
  const items = new Map(), outcomes = new Map([[outcomeId, { id: outcomeId, user_id: user,
    normalized_input_name: 'trứng', confirmed_food_id: foodId, confirmed_at: new Date(), candidates: [{ id: foodId }], rationale: {} }]]);
  const transactions = [];
  let snapshot, failProof = false;
  const rows = (values) => ({ rows: values, rowCount: values.length });
  const enrich = (item) => ({ ...item, nutrition_food: item.food_id === foodId ? { ...food } : null,
    nutrition_proof: [...outcomes.values()].find((o) => o.user_id === item.user_id && o.confirmed_food_id === item.food_id
      && o.rationale.inventory_item_id === item.id)?.rationale ?? null });
  async function query(sql, params = []) {
    if (sql === 'BEGIN') { transactions.push(sql); snapshot = { items: structuredClone(items), outcomes: structuredClone(outcomes) }; return rows([]); }
    if (sql === 'COMMIT') { transactions.push(sql); return rows([]); }
    if (sql === 'ROLLBACK') {
      transactions.push(sql); items.clear(); outcomes.clear();
      for (const [key, value] of snapshot.items) items.set(key, value);
      for (const [key, value] of snapshot.outcomes) outcomes.set(key, value);
      return rows([]);
    }
    if (sql.includes('SELECT DISTINCT f.')) return rows([food]);
    if (sql.includes('FROM nutrition_match_outcomes') && !sql.includes('FROM inventory_items')) {
      const outcome = outcomes.get(params[0]);
      return rows(outcome?.user_id === params[1] ? [outcome] : []);
    }
    if (sql.includes('FROM foods WHERE id')) return rows(params[0] === foodId ? [food] : []);
    if (sql.includes('UPDATE nutrition_match_outcomes SET rationale = rationale ||')) {
      if (failProof) throw new Error('proof persistence failed');
      const outcome = outcomes.get(params[1]);
      if (!outcome || outcome.user_id !== params[2]) return rows([]);
      outcome.rationale = { ...outcome.rationale, ...JSON.parse(params[0]) };
      return rows([outcome]);
    }
    if (sql.includes('UPDATE nutrition_match_outcomes SET rationale = rationale -')) {
      for (const outcome of outcomes.values()) if (outcome.user_id === params[0] && outcome.rationale.inventory_item_id === params[1]) {
        delete outcome.rationale.inventory_item_id; delete outcome.rationale.linked_input_name;
      }
      return rows([]);
    }
    if (sql.includes('INSERT INTO inventory_items')) {
      const [name, quantity, unit, expiry_date, food_id, user_id] = params;
      const item = { id: randomUUID(), name, quantity, unit, expiry_date, food_id, user_id, created_at: new Date() };
      items.set(item.id, item); return rows([item]);
    }
    if (sql.includes('UPDATE inventory_items SET')) {
      const [name, quantity, unit, expiry_date, food_id, id, owner] = params;
      const item = items.get(id);
      if (!item || item.user_id !== owner) return rows([]);
      Object.assign(item, { name, quantity, unit, expiry_date, food_id }); return rows([item]);
    }
    if (sql.includes('FROM inventory_items')) {
      const owner = sql.includes('SELECT name FROM') ? params[1] : params[0];
      const id = sql.includes('SELECT name FROM') ? params[0] : params[1];
      return rows([...items.values()].filter((item) => item.user_id === owner && (!id || item.id === id)).map(enrich));
    }
    throw new Error(`Unexpected inventory test query: ${sql}`);
  }
  t.mock.method(pool, 'query', query);
  t.mock.method(pool, 'connect', async () => ({ query, release() {} }));
  async function call(action, body, id, owner = user) {
    let status = 200, value, error;
    await inventory[action]({ body, params: { id }, user: { id: owner } }, {
      status(code) { status = code; return this; }, json(data) { value = data; return this; }, end() {},
    }, (reason) => { error = reason; });
    return { status, body: value, error };
  }
  return { user, foodId, outcomeId, food, items, outcomes, transactions, call, setFailProof: () => { failProof = true; } };
}
const input = { name: 'trứng', quantity: 100, unit: 'g', expiry_date: null };

test('selected reference attaches owner/name-bound proof, keeps global trust unchanged and survives quantity edits', async (t) => {
  const f = setup(t);
  const created = await f.call('create', { ...input, food_id: f.foodId, nutrition_link_mode: 'selected', nutrition_outcome_id: f.outcomeId });
  assert.equal(created.status, 201); assert.equal(created.error, undefined);
  assert.equal(created.body.nutrition_link_status, 'selected');
  assert.equal(f.outcomes.get(f.outcomeId).rationale.inventory_item_id, created.body.id);
  assert.equal(f.outcomes.get(f.outcomeId).rationale.linked_input_name, 'trứng');
  assert.equal(f.food.validation_status, 'reference_only');
  const updated = await f.call('update', { ...input, quantity: 200, food_id: f.foodId }, created.body.id);
  assert.equal(updated.body.nutrition_link_status, 'selected');
  assert.equal(updated.body.food_id, f.foodId);
  assert.deepEqual(f.transactions, ['BEGIN', 'COMMIT', 'BEGIN', 'COMMIT']);
});

test('forged, foreign, unconfirmed, renamed or already-bound selected outcome cannot save', async (t) => {
  for (const kind of ['foreign', 'unconfirmed', 'renamed', 'bound', 'missing']) await t.test(kind, async (t) => {
    const f = setup(t), outcome = f.outcomes.get(f.outcomeId);
    if (kind === 'foreign') outcome.user_id = randomUUID();
    if (kind === 'unconfirmed') outcome.confirmed_at = null;
    if (kind === 'renamed') outcome.normalized_input_name = 'ức gà';
    if (kind === 'bound') outcome.rationale.inventory_item_id = randomUUID();
    const result = await f.call('create', { ...input, food_id: f.foodId, nutrition_link_mode: 'selected',
      ...(kind === 'missing' ? {} : { nutrition_outcome_id: f.outcomeId }) });
    assert.equal(result.status, 400); assert.equal(f.items.size, 0);
  });
});

test('auto cannot smuggle a reference food UUID; none opts out even with a supplied UUID', async (t) => {
  const f = setup(t);
  const auto = await f.call('create', { ...input, food_id: f.foodId });
  assert.equal(auto.status, 201); assert.equal(auto.body.food_id, null);
  const none = await f.call('create', { ...input, nutrition_link_mode: 'none', food_id: f.foodId });
  assert.equal(none.body.food_id, null); assert.equal(none.body.nutrition_link_status, 'none');
});

test('proof failure rolls back inventory creation', async (t) => {
  const f = setup(t); f.setFailProof();
  const result = await f.call('create', { ...input, food_id: f.foodId, nutrition_link_mode: 'selected', nutrition_outcome_id: f.outcomeId });
  assert.match(result.error?.message ?? '', /proof persistence/);
  assert.equal(f.items.size, 0); assert.deepEqual(f.transactions, ['BEGIN', 'ROLLBACK']);
});

test('rename/none clears old proof and legacy suspicious UUID stays visible but not trusted', async (t) => {
  const f = setup(t);
  const created = await f.call('create', { ...input, food_id: f.foodId, nutrition_link_mode: 'selected', nutrition_outcome_id: f.outcomeId });
  const renamed = await f.call('update', { ...input, name: 'ba chỉ', nutrition_link_mode: 'none' }, created.body.id);
  assert.equal(renamed.body.food_id, null);
  assert.equal(f.outcomes.get(f.outcomeId).rationale.inventory_item_id, undefined);
  f.items.get(created.body.id).food_id = f.foodId;
  const listed = await f.call('list');
  assert.equal(listed.body[0].food_id, f.foodId);
  assert.equal(listed.body[0].nutrition_link_status, 'needs_confirmation');
  assert.equal(listed.body[0].food_validation_status, 'reference_only');
});

test('one confirmed outcome cannot be reused for a second item', async (t) => {
  const f = setup(t);
  const body = { ...input, food_id: f.foodId, nutrition_link_mode: 'selected', nutrition_outcome_id: f.outcomeId };
  assert.equal((await f.call('create', body)).status, 201);
  assert.equal((await f.call('create', body)).status, 400);
  assert.equal(f.items.size, 1);
});

test('none remains unlinked on quantity-only edits even when an eligible profile exists', async (t) => {
  const f = setup(t);
  Object.assign(f.food, { description: 'Trứng gà', validation_status: 'validated', requires_inventory_confirmation: false });
  const created = await f.call('create', { ...input, name: 'Trứng gà', nutrition_link_mode: 'none' });
  const updated = await f.call('update', { ...input, name: 'Trứng gà', quantity: 200, food_id: null }, created.body.id);
  assert.equal(updated.body.food_id, null);
  assert.equal(updated.body.nutrition_link_status, 'none');
});
