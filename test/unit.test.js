import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { encrypt, decrypt } from '../dist/config.js';
import { normalize, validSignature, permitted, day } from '../dist/worker.js';
import { providers, ProviderError } from '../dist/providers.js';

test('AES-GCM binds ciphertext to account and rejects tampering', () => {
  const key = 'ab'.repeat(32);
  const token = encrypt('opaque-token', key, 'a');
  assert.equal(decrypt(token, key, 'a'), 'opaque-token');
  assert.notEqual(token, encrypt('opaque-token', key, 'a'));
  assert.throws(() => decrypt(token, key, 'b'));
  assert.throws(() => decrypt(token + 'aa', key, 'a'));
});

test('signature covers exact webhook bytes', () => {
  const raw = Buffer.from('{"hello": "world"}');
  const signature = 'sha256=' + createHmac('sha256', 'secret').update(raw).digest('hex');
  assert.equal(validSignature(raw, signature, 'secret'), true);
  assert.equal(validSignature(Buffer.from('{"hello":"world"}'), signature, 'secret'), false);
  assert.equal(validSignature(raw, '', 'secret'), false);
});

test('normalizes batched events, including native inbox echoes', () => {
  const time = 1700000000;
  const events = normalize({ object: 'instagram', entry: [{ id: 'a', time,
    changes: [{ field: 'comments', value: { id: 'c', text: 'Narxi?', from: { id: 'u' } } }, { field: 'likes' }],
    messaging: [{ sender: { id: 'a' }, recipient: { id: 'u' }, timestamp: 10, message: { mid: 'm', is_echo: true } }]
  }] });
  assert.deepEqual(events.map(({ kind, externalId, sender, timestamp, echo }) => [kind, externalId, sender, timestamp, echo]), [
    ['comment', 'c', 'u', time * 1000, false], ['dm', 'm', 'u', 10, true]
  ]);
  assert.deepEqual(normalize({ object: 'page' }), []);
});

test('messaging windows reject missing, future and expired timestamps', () => {
  const now = Date.now();
  assert.equal(permitted(now - day, day, now), false);
  assert.equal(permitted(now - day + 1, day, now), true);
  assert.equal(permitted(now + 1, day, now), false);
  assert.equal(permitted(0, day, now), false);
});

test('Meta HTTP adapter sends comment and DM to Instagram Graph and surfaces throttling', async () => {
  const calls = [];
  const api = providers({ META_API_VERSION: 'v25.0' }, async (url, init) => {
    calls.push([url, init]);
    return calls.length < 3 ? Response.json({ message_id: 'out' }) : Response.json({ error: { code: 4 } }, { status: 429 });
  });
  await api.publicReply('comment', 'token', 'Hello');
  await api.direct('account', 'token', { comment_id: 'comment' }, 'Hello');
  assert.match(calls[0][0], /graph\.instagram\.com\/v25\.0\/comment\/replies$/);
  assert.equal(calls[0][1].headers.Authorization, 'Bearer token');
  assert.deepEqual(JSON.parse(calls[1][1].body), { recipient: { comment_id: 'comment' }, message: { text: 'Hello' } });
  await assert.rejects(() => api.direct('account', 'token', { id: 'user' }, 'Hello'),
    error => error instanceof ProviderError && error.status === 429);
});

test('OAuth exchange upgrades token, retrieves profile and subscribes before refresh', async () => {
  const calls = [];
  const responses = [
    { access_token: 'short' }, { access_token: 'long', expires_in: 60 },
    { user_id: '17800000000000000', username: 'shop' }, { success: true },
    { access_token: 'renewed', expires_in: 120 }
  ];
  const api = providers({ META_APP_ID: 'app', META_APP_SECRET: 'secret',
    META_REDIRECT_URI: 'https://biz.example/oauth/instagram/callback', META_API_VERSION: 'v25.0'
  }, async (url, init) => { calls.push([new URL(url), init]); return Response.json(responses.shift()); });
  assert.match(new URL(api.authorization('state')).searchParams.get('scope'), /instagram_business_manage_messages/);
  const result = await api.exchange('code');
  assert.deepEqual(result, { id: '17800000000000000', username: 'shop', token: 'long', expiresIn: 60 });
  assert.equal(calls[0][1].body.get('code'), 'code');
  assert.equal(calls[1][0].searchParams.get('access_token'), 'short');
  assert.equal(calls[2][1].headers.Authorization, 'Bearer long');
  await api.subscribe(result.id, result.token);
  assert.equal(calls[3][0].searchParams.get('subscribed_fields'), 'comments,messages');
  assert.deepEqual(await api.refresh(result.token), { token: 'renewed', expiresIn: 120 });
});

test('Claude adapter sends bounded request and returns actual usage', async () => {
  const api = providers({ CLAUDE_MODEL: 'mock-model', ANTHROPIC_API_KEY: 'mock-key' }, async (url, init) => {
    assert.equal(url, 'https://api.anthropic.com/v1/messages');
    assert.equal(init.headers['x-api-key'], 'mock-key');
    assert.deepEqual(JSON.parse(init.body), { model: 'mock-model', max_tokens: 350,
      system: 'rules', messages: [{ role: 'user', content: 'context' }] });
    return Response.json({ usage: { input_tokens: 42, output_tokens: 10 }, content: [{ type: 'text', text: 'response' }] });
  });
  assert.deepEqual(await api.generate('rules', 'context', 350), { input: 42, output: 10, text: 'response' });
});
