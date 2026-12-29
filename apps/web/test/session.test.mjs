import test from 'node:test';
import assert from 'node:assert/strict';
import { apiRequest } from '../src/lib/api.js';
import { getStoredSession, storeSession, clearSession } from '../src/lib/auth.js';
const memory = new Map();
globalThis.localStorage = { getItem: key => memory.get(key) ?? null, setItem: (key, value) => memory.set(key, value), removeItem: key => memory.delete(key) };
globalThis.window = Object.assign(new EventTarget(), { setTimeout, clearTimeout });
const reply = (status, data) => new Response(JSON.stringify({ data }), { status, headers: { 'content-type': 'application/json' } });
const initial = () => { memory.clear(); storeSession({ accessToken: 'fixture-old', refreshToken: 'fixture-refresh' }); };

test('expired session restores and concurrent requests renew only once', async () => {
  initial(); let rotations = 0;
  globalThis.fetch = async (url, options) => {
    if (url.endsWith('/auth/refresh')) {
      rotations++; await new Promise(resolve => setTimeout(resolve, 10));
      return reply(200, { accessToken: 'fixture-new', refreshToken: 'fixture-next' });
    }
    return options.headers.Authorization === 'Bearer fixture-new' ? reply(200, { restored: true }) : reply(401, {});
  };
  const result = await Promise.all(['/auth/me', '/projects'].map(path => apiRequest(path, { accessToken: 'fixture-old' })));
  assert.ok(result.every(item => item.restored)); assert.equal(rotations, 1);
  assert.equal(getStoredSession().refreshToken, 'fixture-next');
});
test('revoked refresh clears session and requires login', async () => {
  initial(); globalThis.fetch = async () => reply(401, {});
  await assert.rejects(apiRequest('/auth/me', { accessToken: 'fixture-old' }), error => error.status === 401);
  assert.equal(getStoredSession().accessToken, null);
});
test('temporary renewal outage preserves stored session for retry', async () => {
  initial(); globalThis.fetch = async url => reply(url.endsWith('/auth/refresh') ? 503 : 401, {});
  await assert.rejects(apiRequest('/auth/me', { accessToken: 'fixture-old' }), error => error.status === 503);
  assert.equal(getStoredSession().refreshToken, 'fixture-refresh');
});
test('uncertain mutation is never retried', async () => {
  initial(); let calls = 0; globalThis.fetch = async () => { calls++; throw new TypeError('offline'); };
  await assert.rejects(apiRequest('/projects', { method: 'POST', body: {}, accessToken: 'fixture-old' }));
  assert.equal(calls, 1);
});
test('logout while renewing cannot restore a signed-out session', async () => {
  initial(); globalThis.fetch = async url => {
    if (!url.endsWith('/auth/refresh')) return reply(401, {});
    clearSession(); return reply(200, { accessToken: 'fixture-new', refreshToken: 'fixture-next' });
  };
  await assert.rejects(apiRequest('/auth/me', { accessToken: 'fixture-old' }));
  assert.equal(getStoredSession().accessToken, null);
});
test('anonymous OTP failures do not attempt session renewal', async () => {
  initial(); let calls = 0; globalThis.fetch = async () => { calls++; return reply(401, {}); };
  await assert.rejects(apiRequest('/auth/verify-otp', { method: 'POST', body: { otp: 'synthetic' } }));
  assert.equal(calls, 1);
});
