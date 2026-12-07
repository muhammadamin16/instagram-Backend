import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac, randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { MongoClient } from 'mongodb';
import { prepare, table } from '../dist/db.js';
import { createApp } from '../dist/app.js';
import { decrypt } from '../dist/config.js';
import { conversationId, workOne, day } from '../dist/worker.js';
import { ProviderError } from '../dist/providers.js';

const uri = process.env.TEST_MONGODB_URI;
test('admin, signed webhooks, Claude budgeting, delivery, restart recovery and tenant scoping', { skip: !uri }, async t => {
  const mongo = await MongoClient.connect(uri, { serverSelectionTimeoutMS: 5000 });
  const db = mongo.db('bizfly_test_' + randomUUID().replaceAll('-', ''));
  t.after(async () => { try { await db.dropDatabase(); } finally { await mongo.close(); } });
  await prepare(db);
  const config = { JWT_SECRET: 'jwt'.repeat(16), BOOTSTRAP_KEY: 'bootstrap'.repeat(4), META_APP_SECRET: 'meta-secret',
    META_VERIFY_TOKEN: 'test-verify-token', TOKEN_ENCRYPTION_KEY: 'a1'.repeat(32), CLAUDE_MODEL: 'mock',
    CLAUDE_INPUT_MICROUSD_PER_TOKEN: 1, CLAUDE_OUTPUT_MICROUSD_PER_TOKEN: 5 };
  const calls = { public: 0, dm: 0, ai: 0 };
  let throttle = false;
  let uncertain = false;
  const api = {
    authorization: state => 'https://example.test/?state=' + state,
    exchange: async code => ({ id: code, username: 'shop_' + code, token: 'access-token', expiresIn: 3600 * 24 * 60 }),
    subscribe: async () => {}, refresh: async () => ({ token: 'refreshed', expiresIn: 3600 * 24 * 60 }),
    generate: async (_system, context) => {
      calls.ai++;
      const data = JSON.parse(context);
      return { input: 20, output: 6, text: JSON.stringify({ reply: 'Salom!', handoff: data.customerText.includes('operator') }) };
    },
    commentTimestamp: async () => Date.now() - 1000,
    publicReply: async () => ({ id: 'public-' + ++calls.public }),
    direct: async () => {
      calls.dm++;
      if (throttle) { throttle = false; throw new ProviderError('meta', 429); }
      if (uncertain) { uncertain = false; throw new TypeError('connection dropped'); }
      return { message_id: 'dm-' + calls.dm };
    }
  };
  const server = createApp(db, config, api).listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise(resolve => server.close(resolve)));
  const root = 'http://127.0.0.1:' + server.address().port;
  async function request(path, { method = 'GET', body, token, headers = {}, status = 200 } = {}) {
    const response = await fetch(root + path, { method, headers: {
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...(token ? { Authorization: 'Bearer ' + token } : {}), ...headers
    }, body: body === undefined ? undefined : JSON.stringify(body) });
    const content = await response.text();
    assert.equal(response.status, status, content);
    return response.headers.get('Content-Type')?.includes('application/json') ? JSON.parse(content) : content;
  }
  async function register(email) {
    const body = { email, password: 'safe test passphrase' };
    await request('/api/auth/register', { method: 'POST', body, headers: { 'X-Bootstrap-Key': config.BOOTSTRAP_KEY }, status: 201 });
    return (await request('/api/auth/login', { method: 'POST', body })).token;
  }
  async function link(code, token) {
    const { url } = await request('/api/instagram/oauth', { method: 'POST', token });
    const state = new URL(url).searchParams.get('state');
    const path = '/oauth/instagram/callback?' + new URLSearchParams({ state, code });
    await request(path);
    await request(path, { status: 400 });
  }
  async function event(entry, status = 200, invalid = false) {
    const body = { object: 'instagram', entry: [{ id: 'a', time: Math.floor(Date.now() / 1000), ...entry }] };
    const sig = 'sha256=' + createHmac('sha256', config.META_APP_SECRET).update(JSON.stringify(body)).digest('hex');
    return request('/webhooks/instagram', { method: 'POST', body,
      headers: { 'X-Hub-Signature-256': invalid ? 'bad' : sig }, status });
  }
  function message(mid, text, timestamp = Date.now(), echo = false) {
    return { messaging: [{ sender: { id: echo ? 'a' : 'customer' }, recipient: { id: echo ? 'customer' : 'a' },
      timestamp, message: { mid, text, ...(echo ? { is_echo: true } : {}) } }] };
  }
  const work = () => workOne(db, config, api);
  const jobs = table(db, 'webhook_events');
  await request('/health');
  await request('/ready');
  assert.equal(await request('/webhooks/instagram?hub.mode=subscribe&hub.verify_token=test-verify-token&hub.challenge=123'), '123');
  await request('/api/accounts', { status: 401 });
  await event({}, 401, true);

  const token = await register('a@example.test');
  const outsider = await register('b@example.test');
  await link('a', token);
  await link('second', token);
  const accounts = await request('/api/accounts', { token });
  assert.equal(accounts.length, 2);
  assert.ok(accounts.every(account => !('token' in account)));
  assert.deepEqual(await request('/api/accounts', { token: outsider }), []);
  const linked = await table(db, 'instagram_accounts').findOne({ _id: 'a' });
  assert.equal(decrypt(linked.token, config.TOKEN_ENCRYPTION_KEY, 'a'), 'access-token');
  await table(db, 'instagram_accounts').updateOne({ _id: 'a' }, { $set: { tokenUpdatedAt: new Date(Date.now() - 2 * day) } });
  await request('/api/accounts/a/refresh', { method: 'POST', token, status: 204 });
  await request('/api/accounts/a/ai', { token: outsider, status: 404 });
  const base = '/api/accounts/a';
  await request(base + '/ai', { method: 'PATCH', token, body: { enabled: true, business: 'Delivery on Mondays' } });
  await request(base + '/rules', { method: 'PATCH', token, body: { comments: true, privateReply: true, direct: true } });
  const product = await request(base + '/products', { method: 'POST', token, status: 201,
    body: { name: 'Tea', description: 'Green tea', price: 5000, currency: 'UZS' } });
  await request(base + '/products/' + product._id, { method: 'PUT', token,
    body: { name: 'Tea', description: 'Green tea', price: 6000, currency: 'UZS' } });

  const comment = { changes: [{ field: 'comments', value: { id: 'c1', text: 'Narxi qancha?', from: { id: 'customer' } } }] };
  await event(comment);
  await event(comment);
  assert.equal(await work(), true);
  assert.equal(await work(), false);
  assert.deepEqual(calls, { public: 1, dm: 1, ai: 1 });
  await event({ changes: [{ field: 'comments', value: { id: 'spam', text: 'https://spam.test', from: { id: 'bot' } } }] });
  await work();
  await event(message('expired', 'Salom', Date.now() - day));
  await work();
  assert.equal(calls.ai, 1);

  await event(message('m1', 'Yetkazish bormi?'));
  await jobs.updateOne({ externalId: 'm1' }, { $set: { status: 'working', leaseUntil: new Date(0) } });
  throttle = true;
  await work();
  await jobs.updateOne({ externalId: 'm1' }, { $set: { availableAt: new Date(0) } });
  await work();
  assert.deepEqual(calls, { public: 1, dm: 3, ai: 2 });
  await event(message('m2', 'Operator kerak, operator'));
  await work();
  const conversation = base + '/conversations/' + encodeURIComponent(conversationId('a', 'customer'));
  const history = await request(conversation + '/messages', { token });
  assert.ok(history.some(item => item.direction === 'inbound'));
  assert.equal((await request(base + '/conversations', { token }))[0].handoff, true);
  await event(message('m3', 'Salom'));
  await work();
  assert.equal(calls.ai, 3);
  const manual = { method: 'POST', body: { text: 'Yordam beraman' }, token,
    headers: { 'Idempotency-Key': 'same-message-key-123' } };
  await request(conversation + '/messages', { ...manual, status: 201 });
  await request(conversation + '/messages', manual);
  await request(conversation + '/messages', { ...manual, body: { text: 'Other message' }, status: 409 });
  await request(conversation, { method: 'PATCH', body: { paused: false }, token, status: 204 });
  await event(message('m4', 'Salom'));
  uncertain = true;
  await work();
  await jobs.updateOne({ externalId: 'm4' }, { $set: { availableAt: new Date(0) } });
  await work();
  assert.deepEqual(calls, { public: 1, dm: 5, ai: 4 });
  await event(message('manual-echo', 'Native reply', Date.now(), true));
  await jobs.updateOne({ externalId: 'manual-echo' }, { $set: { availableAt: new Date(0) } });
  await work();
  assert.equal((await request(base + '/conversations', { token }))[0].paused, true);
  await request(conversation, { method: 'PATCH', body: { paused: false }, token, status: 204 });
  await request(base + '/ai', { method: 'PATCH', body: { dailyMicroUsd: 0 }, token });
  await event(message('m5', 'Budget check'));
  await work();
  assert.equal(calls.ai, 4);
  const stats = await request(base + '/stats?period=month', { token });
  assert.equal(stats.repliedComments, 1);
  assert.deepEqual(stats.usage, { inputTokens: 80, outputTokens: 24, costMicroUsd: 200, unresolvedMicroUsd: 0 });
  await request(base + '/products/' + product._id, { method: 'DELETE', token, status: 204 });
  await request(base, { method: 'DELETE', token, status: 204 });
});
