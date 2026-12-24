const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const { createHmac, randomUUID } = require('node:crypto');
const token = (sub) => {
  const payload = Buffer.from(JSON.stringify({ sub, exp: Date.now() + 60000 })).toString('base64url');
  return `${payload}.${createHmac('sha256', 'offline-test-secret').update(payload).digest('base64url')}`;
};

function setup(fetch) {
  const values = new Map();
  const localStorage = {
    get length() { return values.size; },
    key: (i) => [...values.keys()][i] ?? null,
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: (key) => values.delete(key),
  };
  const source = fs.readFileSync(__dirname + '/inventory.service.ts', 'utf8');
  const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, experimentalDecorators: true } }).outputText;
  const exports = {};
  let tail = Promise.resolve();
  const navigator = { onLine: true, locks: { request: (_name, fn) => { const result = tail.then(fn); tail = result.catch(() => {}); return result; } } };
  vm.runInNewContext(js, { exports, require: () => ({ Injectable: () => (target) => target }), window: { location: { protocol: 'http:', hostname: 'localhost' } }, localStorage, navigator, crypto: { randomUUID }, atob, fetch, console });
  const service = new exports.InventoryService();
  service.setUserScope('a');
  localStorage.setItem('pantry_auth_token', token('a'));
  return { service, localStorage, navigator };
}
const item = { name: 'Gạo', quantity: 1, unit: 'kg', expiry_date: null, food_id: null };
const response = (data) => ({ ok: true, status: 200, json: async () => data });

test('logout preserves pending work for its owner', () => {
  const { service, localStorage } = setup(() => {});
  service.setUserScope('a');
  const key = 'pantry_inventory_queue_v1:a';
  localStorage.setItem(key, JSON.stringify([{ id: 'op-1', type: 'create', tempId: 'tmp', payload: item }]));
  service.logout();
  assert.notEqual(localStorage.getItem(key), null);
});

test('changing account during sync never sends old operations with another token', async () => {
  let release;
  const calls = [];
  const { service, localStorage } = setup(async (_url, options) => {
    calls.push(options.headers.Authorization);
    if (calls.length === 1) await new Promise((resolve) => { release = resolve; });
    return response({ id: 'server', ...item });
  });
  service.setUserScope('a');
  localStorage.setItem('pantry_auth_token', token('a'));
  localStorage.setItem('pantry_inventory_queue_v1:a', JSON.stringify([
    { id: 'op-1', type: 'create', tempId: 'tmp-1', payload: item },
    { id: 'op-2', type: 'create', tempId: 'tmp-2', payload: item },
  ]));
  const sync = service.syncPending();
  await new Promise((resolve) => setImmediate(resolve));
  service.setUserScope('b');
  const tokenB = token('b');
  localStorage.setItem('pantry_auth_token', tokenB);
  release();
  await sync;
  assert.ok(!calls.includes(`Bearer ${tokenB}`));
});

test('lost response after create must not trigger automatic duplicate POST', async () => {
  let creates = 0;
  const { service, localStorage } = setup(async () => {
    creates += 1;
    if (creates === 1) throw new Error('response lost after commit');
    return response({ id: 'server', ...item });
  });
  service.setUserScope('a');
  localStorage.setItem('pantry_auth_token', token('a'));
  await assert.rejects(service.create(item), /Chưa xác định/);
  await service.syncPending();
  assert.equal(creates, 1);
});

test('another tab changing storage scope blocks old queue and cache access', async () => {
  let calls = 0;
  const { service, localStorage } = setup(async () => { calls++; return response([]); });
  localStorage.setItem('pantry_inventory_queue_v1:a', JSON.stringify([{ id: 'q', type: 'create', tempId: 'tmp_a', payload: item }]));
  localStorage.setItem('pantry_inventory_cache_v1:a', JSON.stringify([{ id: 'private', ...item }]));
  localStorage.setItem('pantry_user_scope', 'b');
  localStorage.setItem('pantry_auth_token', token('b'));
  await assert.rejects(service.syncPending(), /Phiên/);
  await assert.rejects(service.list(), /Phiên/);
  assert.equal(calls, 0);
});

test('token subject must match storage scope before mutation', async () => {
  let calls = 0;
  const { service, localStorage } = setup(async () => { calls++; return response({}); });
  localStorage.setItem('pantry_auth_token', token('b'));
  await assert.rejects(service.create(item), /Phiên/);
  assert.equal(calls, 0);
});

test('queued temporary item can be edited and deleted after reconnect without HTTP', async () => {
  let calls = 0;
  const { service, navigator } = setup(async () => { calls++; return response({ id: 'server', ...item }); });
  navigator.onLine = false;
  const created = await service.create(item);
  navigator.onLine = true;
  const updated = await service.update(created.id, { ...item, quantity: 2 });
  assert.equal(updated.quantity, 2);
  await service.remove(created.id);
  assert.equal(service.hasPendingChanges(), false);
  assert.equal(calls, 0);
});

test('explicit uncertain retry sends immediately and clears queue', async () => {
  let calls = 0;
  const { service } = setup(async () => { if (++calls === 1) throw new Error('lost'); return response({ id: 'server', ...item }); });
  await assert.rejects(service.create(item), /Chưa xác định/);
  await service.resolveUncertain(service.getUncertainChanges()[0].id, 'retry');
  assert.equal(calls, 2);
  assert.equal(service.hasPendingChanges(), false);
});

test('queue restores offline create when cache write fails', async () => {
  const { service, localStorage, navigator } = setup(async () => { throw new Error('offline'); });
  navigator.onLine = false;
  const setItem = localStorage.setItem;
  localStorage.setItem = (key, value) => { if (key.startsWith('pantry_inventory_cache')) throw new Error('QuotaExceededError'); setItem(key, value); };
  await service.create(item).catch(() => {});
  const restarted = new service.constructor();
  restarted.setUserScope('a');
  const items = await restarted.list();
  assert.equal(items.length, 1);
  assert.equal(items[0].name, item.name);
});

test('cache failure after server success retains uncertain operation for reconciliation', async () => {
  const { service, localStorage } = setup(async () => response({ id: 'server', ...item }));
  const setItem = localStorage.setItem;
  localStorage.setItem = (key, value) => { if (key.startsWith('pantry_inventory_cache')) throw new Error('QuotaExceededError'); setItem(key, value); };
  await assert.rejects(service.create(item), /Quota/);
  assert.equal(service.getUncertainChanges().length, 1);
});

test('queue persistence failure prevents HTTP mutation', async () => {
  let calls = 0;
  const { service, localStorage } = setup(async () => { calls++; return response({}); });
  localStorage.setItem = () => { throw new Error('QuotaExceededError'); };
  await assert.rejects(service.create(item), /Quota/);
  assert.equal(calls, 0);
});

test('uncertain temporary create cannot be edited or deleted before reconciliation', async () => {
  const { service } = setup(async () => { throw new Error('lost after commit'); });
  await assert.rejects(service.create(item), /Chưa xác định/);
  const change = service.getUncertainChanges()[0];
  await assert.rejects(service.update(change.tempId, { ...item, quantity: 2 }), /đối chiếu/);
  await assert.rejects(service.remove(change.tempId), /đối chiếu/);
  assert.equal(service.getUncertainChanges().length, 1);
});

test('offline update recovers from queue even when cached item was lost', async () => {
  const { service, navigator } = setup(async () => { throw new Error('offline'); });
  navigator.onLine = false;
  await service.update('server', { ...item, quantity: 3 });
  const restarted = new service.constructor();
  restarted.setUserScope('a');
  const items = await restarted.list();
  assert.equal(items.length, 1);
  assert.equal(items[0].quantity, 3);
});

test('successful create leaves one server item and no temporary ghost', async () => {
  const { service, localStorage } = setup(async () => response({ id: 'server', ...item }));
  await service.create(item);
  const cached = JSON.parse(localStorage.getItem('pantry_inventory_cache_v1:a'));
  assert.equal(cached.length, 1);
  assert.equal(cached[0].id, 'server');
  assert.equal(service.hasPendingChanges(), false);
});

test('confirmed create maps dependent updates to server ID', async () => {
  const calls = [];
  const { service, localStorage } = setup(async (url, options) => {
    calls.push({ url, method: options.method });
    return response(options.method ? { id: 'server', ...item, quantity: 4 } : [{ id: 'server', ...item }]);
  });
  localStorage.setItem('pantry_inventory_queue_v1:a', JSON.stringify([
    { id: 'c', type: 'create', tempId: 'tmp_old', payload: item, created_at: '', uncertain: true },
    { id: 'u', type: 'update', itemId: 'tmp_old', payload: { ...item, quantity: 4 } },
  ]));
  await service.resolveUncertain('c', 'applied', 'server');
  await service.syncPending();
  assert.equal(calls.some((call) => call.method === 'POST'), false);
  assert.equal(calls.some((call) => call.url.endsWith('/server') && call.method === 'PATCH'), true);
  assert.equal(service.hasPendingChanges(), false);
});

test('cross-tab session change while request is in flight preserves old uncertain queue', async () => {
  let release;
  let started;
  const sent = [];
  const ready = new Promise((resolve) => { started = resolve; });
  const { service, localStorage } = setup(async (_url, options) => {
    sent.push(options.headers.Authorization);
    started();
    await new Promise((resolve) => { release = resolve; });
    return response({ id: 'server', ...item });
  });
  const tokenA = localStorage.getItem('pantry_auth_token');
  const creating = service.create(item);
  await ready;
  localStorage.setItem('pantry_user_scope', 'b');
  localStorage.setItem('pantry_auth_token', token('b'));
  release();
  await assert.rejects(creating, /Phiên/);
  assert.deepEqual(sent, [`Bearer ${tokenA}`]);
  const queueA = JSON.parse(localStorage.getItem('pantry_inventory_queue_v1:a'));
  assert.equal(queueA.length, 1);
  assert.equal(queueA[0].uncertain, true);
  assert.equal(localStorage.getItem('pantry_inventory_queue_v1:b'), null);
  assert.equal(localStorage.getItem('pantry_inventory_cache_v1:b'), null);
});

test('failed queue acknowledgement after HTTP success cannot automatically replay create', async () => {
  let calls = 0;
  const { service, localStorage } = setup(async () => { calls++; return response({ id: 'server', ...item }); });
  const setItem = localStorage.setItem;
  localStorage.setItem = (key, value) => {
    if (key.startsWith('pantry_inventory_queue') && value === '[]') throw new Error('QuotaExceededError');
    setItem(key, value);
  };
  await assert.rejects(service.create(item), /Quota/);
  const restarted = new service.constructor();
  restarted.setUserScope('a');
  await restarted.syncPending();
  assert.equal(calls, 1);
  assert.equal(restarted.getUncertainChanges().length, 1);
  assert.equal(JSON.parse(localStorage.getItem('pantry_inventory_cache_v1:a'))[0].id, 'server');
});

test('saving a form again after uncertain create cannot enqueue a duplicate', async () => {
  let calls = 0;
  const { service, localStorage } = setup(async () => { calls++; throw new Error('response lost after commit'); });
  await assert.rejects(service.create(item), /Chưa xác định/);
  const before = localStorage.getItem('pantry_inventory_queue_v1:a');
  await assert.rejects(service.create(item), /đối chiếu/);
  await assert.rejects(service.create({ ...item, quantity: 2 }), /đối chiếu/);
  assert.equal(localStorage.getItem('pantry_inventory_queue_v1:a'), before);
  assert.equal(calls, 1);
});

for (const first of ['update', 'remove']) {
  test(`uncertain ${first} blocks repeated update and delete on the same item`, async () => {
    let calls = 0;
    const { service, localStorage } = setup(async () => { calls++; throw new Error('response lost after commit'); });
    await assert.rejects(first === 'update' ? service.update('server', item) : service.remove('server'), /Chưa xác định/);
    const before = localStorage.getItem('pantry_inventory_queue_v1:a');
    await assert.rejects(service.update('server', { ...item, quantity: 2 }), /đối chiếu/);
    await assert.rejects(service.remove('server'), /đối chiếu/);
    assert.equal(localStorage.getItem('pantry_inventory_queue_v1:a'), before);
    assert.equal(calls, 1);
  });
}
