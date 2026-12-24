const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

function setup(implementation = async () => ({ id: 'account' })) {
  const exports = {};
  const core = { Component: () => (value) => value, Output: () => () => {}, EventEmitter: class { emit() {} } };
  vm.runInNewContext(ts.transpileModule(fs.readFileSync(__dirname + '/auth.component.ts', 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, experimentalDecorators: true },
  }).outputText, {
    exports, require: () => core, Error,
    FormData: class { constructor(form) { this.values = form.values; } get(name) { return this.values[name] ?? null; } },
  });
  const calls = [];
  const service = async (...args) => { calls.push(args); return implementation(...args); };
  const component = new exports.AuthComponent({ login: service, register: service }, { markForCheck() {} });
  function event(values) {
    return { preventDefault() {}, currentTarget: { values, querySelector: () => ({ focus() {} }) } };
  }
  return { component, calls, event };
}

test('auth reports field validation without requesting the API', async () => {
  const { component, calls, event } = setup();
  component.authMode = 'signup';
  await component.submit(event({ name: ' ', email: 'invalid', password: 'short' }));
  assert.ok(component.fieldErrors.name);
  assert.ok(component.fieldErrors.email);
  assert.ok(component.fieldErrors.password);
  assert.equal(calls.length, 0);
  assert.equal(component.busy, false);
  assert.equal(component.formError, '');
});

test('auth preserves input after credential errors and presents a form error only', async () => {
  const { component, calls, event } = setup(async () => { throw new Error('Email hoặc mật khẩu không chính xác.'); });
  const values = { email: 'user@example.com', password: 'password-test' };
  await component.submit(event(values));
  assert.match(component.formError, /Email hoặc mật khẩu/);
  assert.equal(Object.keys(component.fieldErrors).length, 0);
  assert.equal(values.email, 'user@example.com');
  assert.equal(values.password, 'password-test');
  assert.equal(calls.length, 1);
  assert.equal(component.busy, false);
});

test('auth rejects invalid registration bounds and accepts valid trimmed fields', async () => {
  const { component, calls, event } = setup();
  component.authMode = 'signup';
  await component.submit(event({ name: 'a'.repeat(81), email: 'user@example.com', password: 'a'.repeat(129) }));
  assert.ok(component.fieldErrors.name);
  assert.ok(component.fieldErrors.password);
  assert.equal(calls.length, 0);
  await component.submit(event({ name: ' Đức ', email: ' user@example.com ', password: 'password-test' }));
  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0], ['Đức', 'user@example.com', 'password-test']);
});

test('auth prevents concurrent submission and mode changes while a request is pending', async () => {
  let resolve;
  const pending = new Promise((done) => { resolve = done; });
  const { component, calls, event } = setup(() => pending);
  const submission = component.submit(event({ email: 'user@example.com', password: 'password-test' }));
  const duplicate = component.submit(event({ email: 'other@example.com', password: 'password-test' }));
  component.toggleMode();
  const pendingMode = component.authMode;
  resolve({ id: 'account' });
  await Promise.all([submission, duplicate]);
  assert.equal(calls.length, 1);
  assert.equal(pendingMode, 'login');
  assert.equal(component.busy, false);
});
