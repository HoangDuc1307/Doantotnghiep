import assert from 'node:assert/strict';
import test from 'node:test';
import { createRateLimit } from './rate-limit.js';

function call(limiter, request = { ip: '127.0.0.1' }) {
  const result = { status: 200, headers: {}, allowed: false };
  const response = {
    set(name, value) { result.headers[name] = value; return this; },
    status(value) { result.status = value; return this; },
    json(body) { result.body = body; },
  };
  limiter(request, response, () => { result.allowed = true; });
  return result;
}

test('rate limit permits the boundary, rejects excess with Retry-After, and resets at expiry', (t) => {
  let now = 1000;
  t.mock.method(Date, 'now', () => now);
  const limiter = createRateLimit(2, 60_000);
  assert.equal(call(limiter).allowed, true);
  assert.equal(call(limiter).allowed, true);
  now += 1000;
  const denied = call(limiter);
  assert.equal(denied.status, 429);
  assert.equal(denied.headers['Retry-After'], '59');
  assert.equal(typeof denied.body.message, 'string');
  now = 61_000;
  assert.equal(call(limiter).allowed, true);
});

test('authenticated limits isolate users sharing an IP and ignore caller-supplied identity headers', () => {
  const limiter = createRateLimit(1, 60_000);
  assert.equal(call(limiter, { ip: 'shared', user: { id: 'a' } }).allowed, true);
  assert.equal(call(limiter, { ip: 'shared', user: { id: 'b' } }).allowed, true);
  assert.equal(call(limiter, { ip: 'shared', user: { id: 'a' }, headers: { 'x-forwarded-for': 'other' } }).status, 429);
});

test('unauthenticated limits use the socket IP, not forwarded headers', () => {
  const limiter = createRateLimit(1, 60_000);
  assert.equal(call(limiter, { ip: 'same', headers: { 'x-forwarded-for': 'first' } }).allowed, true);
  assert.equal(call(limiter, { ip: 'same', headers: { 'x-forwarded-for': 'second' } }).status, 429);
});

test('counter capacity fails closed and expired keys are reclaimed', (t) => {
  let now = 0;
  t.mock.method(Date, 'now', () => now);
  const limiter = createRateLimit(1, 1000);
  for (let i = 0; i < 10_000; i++) assert.equal(call(limiter, { ip: String(i) }).allowed, true);
  assert.equal(call(limiter, { ip: 'overflow' }).status, 429);
  now = 1000;
  assert.equal(call(limiter, { ip: 'overflow' }).allowed, true);
});
