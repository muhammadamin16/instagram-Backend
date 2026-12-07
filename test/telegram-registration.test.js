import assert from 'node:assert/strict';
import { once } from 'node:events';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import { MongoClient } from 'mongodb';
import { createApp } from '../dist/app.js';
import { prepare, table } from '../dist/db.js';
import { decrypt } from '../dist/config.js';
import { accountProfile, normalizePhone } from '../dist/telegram-auth.js';

test('phone form variants normalize without conferring admin access', () => {
  const config = { SUPER_ADMIN_PHONE: '+998990299959' };
  assert.equal(normalizePhone('99 029 99 59'), config.SUPER_ADMIN_PHONE);
  assert.equal(normalizePhone('+998 (99) 029-99-59'), config.SUPER_ADMIN_PHONE);
  assert.equal(normalizePhone('998abc'), null);
  assert.equal(accountProfile({ _id: 'x', email: 'a@example.test', phone: config.SUPER_ADMIN_PHONE }, config).role, 'Owner');
});

test('Telegram proves ownership, backend checks admin role, and WhatsApp token stays server-side', {
  skip: !process.env.TEST_MONGODB_URI
}, async t => {
  const client = await MongoClient.connect(process.env.TEST_MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
  const db = client.db('telegram_test_' + randomUUID().replaceAll('-', ''));
  t.after(async () => { try { await db.dropDatabase(); } finally { await client.close(); } });
  await prepare(db);
  const config = {
    JWT_SECRET: 'test_secret_'.repeat(5), BOOTSTRAP_KEY: 'bootstrap_'.repeat(5),
    TELEGRAM_BOT_TOKEN: '12345678:test-telegram-token', TELEGRAM_BOT_USERNAME: 'BizFlowTestBot',
    TELEGRAM_WEBHOOK_SECRET: 'test_webhook_secret_123', SUPER_ADMIN_PHONE: '+998990299959',
    TOKEN_ENCRYPTION_KEY: 'ab'.repeat(32), META_API_VERSION: 'v25.0'
  };
  const sends = [];
  const providerFetch = async (url, init) => {
    const target = new URL(url);
    if (target.hostname === 'api.telegram.org') {
      sends.push(JSON.parse(init.body));
      return Response.json({ ok: true });
    }
    assert.equal(target.hostname, 'graph.facebook.com');
    assert.equal(init.headers.Authorization, 'Bearer test_wa_access_token_abc');
    return Response.json({
      id: '123456789', display_phone_number: '+998999999999', verified_name: 'BizFlow Test'
    });
  };
  const server = createApp(db, config, {}, () => true, providerFetch).listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise(resolve => server.close(resolve)));
  const root = 'http://127.0.0.1:' + server.address().port;

  async function call(path, { body, method = body ? 'POST' : 'GET', status = 200, token, headers = {} } = {}) {
    const result = await fetch(root + path, {
      method, headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: 'Bearer ' + token } : {}),
        ...headers
      }, body: body ? JSON.stringify(body) : undefined
    });
    const text = await result.text();
    assert.equal(result.status, status, text);
    return text ? JSON.parse(text) : null;
  }

  const expected = { name: 'BizFlow', surname: 'Owner', email: 'owner@example.test', phone: '99 029 99 59', password: 'secureTestPassword123' };
  const start = await call('/api/auth/register/telegram', { body: expected, status: 201 });
  const validHeaders = { 'X-Telegram-Bot-Api-Secret-Token': config.TELEGRAM_WEBHOOK_SECRET };
  const telegram = {
    from: { id: 123456 }, chat: { id: 123456, type: 'private' }, text: '/start ' + start.challenge
  };
  await call('/webhooks/telegram', { body: { message: telegram }, status: 401 });
  await call('/webhooks/telegram', { body: { message: telegram }, headers: validHeaders, status: 204 });
  assert.equal(sends[0].reply_markup.keyboard[0][0].request_contact, true);
  assert.equal(await table(db, 'users').countDocuments(), 0);
  const { text: _text, ...contactMessage } = telegram;
  await call('/webhooks/telegram', { body: { message: {
    ...contactMessage, contact: { phone_number: expected.phone, user_id: 111 }
  } }, headers: validHeaders, status: 204 });
  assert.match(sends.at(-1).text, /mos kelmadi/);
  await call('/webhooks/telegram', { body: { message: {
    ...contactMessage, contact: { phone_number: expected.phone, user_id: telegram.from.id }
  } }, headers: validHeaders, status: 204 });
  const code = sends.at(-1).text.match(/\d{8}/)[0];
  const path = '/api/auth/register/telegram/verify';
  await call(path, { body: { challenge: start.challenge, code: code === '00000000' ? '00000001' : '00000000' }, status: 400 });
  const account = await call(path, { body: { challenge: start.challenge, code }, status: 201 });
  assert.equal(account.user.role, 'Super Admin');
  assert.equal(account.user.phoneVerified, true);
  await call(path, { body: { challenge: start.challenge, code }, status: 400 });
  const authenticated = await call('/api/auth/login', { body: { identifier: '+998 99 029 99 59', password: expected.password } });
  assert.equal(authenticated.user.role, 'Super Admin');
  const overview = await call('/api/platform/overview', { token: authenticated.token });
  assert.equal(overview.verifiedUsers, 1);
  await call('/api/auth/register', {
    status: 201, headers: { 'X-Bootstrap-Key': config.BOOTSTRAP_KEY },
    body: { email: 'member@example.test', password: expected.password }
  });
  const member = await call('/api/auth/login', { body: { email: 'member@example.test', password: expected.password } });
  await call('/api/platform/overview', { token: member.token, status: 403 });
  await call('/api/platform/users', { token: member.token, status: 403 });
  const users = await call('/api/platform/users', { token: authenticated.token });
  assert.equal(users.length, 2);
  assert.ok(users.every(user => !user.passwordHash && !user.phone));

  const wa = '/api/integrations/whatsapp';
  const result = await call(wa, {
    method: 'PUT', token: authenticated.token, body: { phoneNumberId: '123456789', accessToken: 'test_wa_access_token_abc' }
  });
  assert.equal(result.connection.displayPhone, '+998999999999');
  assert.ok(!JSON.stringify(result).includes('test_wa_access_token_abc'));
  assert.equal((await call(wa, { token: member.token })).connection, null);
  const stored = await table(db, 'whatsapp_connections').findOne({ _id: account.user.id });
  assert.equal(decrypt(stored.token, config.TOKEN_ENCRYPTION_KEY, 'whatsapp:' + account.user.id), 'test_wa_access_token_abc');
  await call(wa, { token: authenticated.token, method: 'DELETE', status: 204 });
  assert.equal((await call(wa, { token: authenticated.token })).connection, null);
});
