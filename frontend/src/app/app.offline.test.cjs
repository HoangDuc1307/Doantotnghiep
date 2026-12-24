const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

function setup() {
  const exports = {};
  const source = fs.readFileSync(__dirname + '/app.component.ts', 'utf8');
  vm.runInNewContext(ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, experimentalDecorators: true } }).outputText, {
    exports, require: () => ({ Component: () => (target) => target, HostListener: () => () => {}, ViewChild: () => () => {} }),
    window: { location: { pathname: '/' }, confirm: () => true, scrollTo() {} }, requestAnimationFrame: (callback) => callback(),
  });
  let synced = 0;
  const inventory = {
    getToken: () => 'test-session', hasPendingChanges: () => true,
    isNetworkError: () => false,
    resolveUncertain: async () => {}, syncPending: async () => { synced++; return { synced: 1, failed: 0, remaining: 0 }; },
    list: async () => [{ id: 'server-item' }],
  };
  const app = new exports.AppComponent(inventory, { markForCheck() {} });
  app.authenticated = true;
  app.account = { id: 'owner' };
  return { app, inventory, synced: () => synced };
}

test('reconciliation resumes pending sync after a confirmed retry', async () => {
  const { app, synced } = setup();
  await app.reconcile({ id: 'op', type: 'delete', itemId: 'item' }, 'retry');
  assert.equal(synced(), 1);
  assert.equal(app.items[0].id, 'server-item');
  assert.equal(app.reconciliationLoading, false);
});

test('a session change while reconciling never resumes sync for another account', async () => {
  const { app, inventory, synced } = setup();
  inventory.resolveUncertain = async () => { app.account = { id: 'other' }; };
  await app.reconcile({ id: 'op', type: 'delete', itemId: 'item' }, 'retry');
  assert.equal(synced(), 0);
});

test('another tab changing the login clears visible private data without logging out that tab', () => {
  const { app, inventory } = setup();
  let logouts = 0;
  inventory.logout = () => { logouts++; };
  app.items = [{ id: 'private' }];
  app.profileDialogOpen = true;
  app.onStorage({ key: 'pantry_auth_token' });
  assert.equal(app.authenticated, false);
  assert.equal(app.account, null);
  assert.equal(app.items.length, 0);
  assert.equal(app.profileDialogOpen, false);
  assert.equal(logouts, 0);
});

test('an old session response cannot restore private data after another tab changes login', async () => {
  const { app, inventory } = setup();
  let scopes = 0;
  inventory.setUserScope = () => { scopes++; };
  inventory.logout = () => {};
  inventory.me = async () => {
    inventory.getToken = () => 'new-session';
    app.onStorage({ key: 'pantry_auth_token' });
    return { id: 'owner' };
  };
  await app.restoreSession();
  assert.equal(scopes, 0);
  assert.equal(app.authenticated, false);
});

test('a stale session failure cannot log out the new session in another tab', async () => {
  const { app, inventory } = setup();
  let logouts = 0;
  inventory.logout = () => { logouts++; };
  inventory.me = async () => {
    inventory.getToken = () => 'new-session';
    throw new Error('Old session rejected');
  };
  await app.restoreSession();
  assert.equal(logouts, 0);
});

test('reconnecting after an offline reload restores account details before syncing', async () => {
  const { app, inventory } = setup();
  app.account = null;
  inventory.me = async () => ({ id: 'owner', daily_calorie_target: 2000 });
  inventory.setUserScope = () => {};
  await app.onOnline();
  assert.equal(app.account?.id, 'owner');
  assert.equal(app.account?.daily_calorie_target, 2000);
});
