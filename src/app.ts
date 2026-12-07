import { randomUUID, randomBytes } from 'node:crypto';
import express, { type Request, type Response } from 'express';
import { rateLimit } from 'express-rate-limit';
import jwt from 'jsonwebtoken';
import type { Db } from 'mongodb';
import { z } from 'zod';
import { encrypt, decrypt, equal, type Config } from './config.js';
import { table, duplicate } from './db.js';
import { type Providers } from './providers.js';
import { day, defaults, ruleDefaults, enqueue, logError, normalize, permitted, refreshAccount, sendOnce, validSignature } from './worker.js';

import { whatsappRoutes } from './whatsapp.js';
import { accountProfile, hash, HttpError, normalizePhone, sessionFor, telegramConfigured, telegramRoutes } from './telegram-auth.js';

const missing = () => new HttpError(404, 'not_found');
const auth = z.object({ email: z.email().max(254).transform(value => value.toLowerCase()), password: z.string().min(12).max(128) }).strict();
const settings = z.object({
  enabled: z.boolean(), prompt: z.string().max(2000), business: z.string().max(6000),
  dailyMicroUsd: z.number().int().min(0).max(1000000000), monthlyMicroUsd: z.number().int().min(0).max(1000000000)
}).strict().partial();
const word = z.string().trim().min(1).max(80);
const rules = z.object({ comments: z.boolean(), direct: z.boolean(), privateReply: z.boolean(),
  keywords: z.array(word).max(30), blockedWords: z.array(word).max(30) }).strict().partial();
const product = z.object({
  name: z.string().trim().min(1).max(120), description: z.string().trim().max(400),
  price: z.number().nonnegative().max(1e12), currency: z.string().regex(/^[A-Z]{3}$/), active: z.boolean().default(true)
}).strict();
const page = z.object({ limit: z.coerce.number().int().min(1).max(100).default(30), offset: z.coerce.number().int().min(0).max(10000).default(0) });
const id = z.string().min(1).max(250);

export function createApp(db: Db, config: Config, api: Providers, ready = () => true, request: typeof fetch = fetch) {
  const app = express();
  app.disable('x-powered-by');
  app.set('query parser', 'simple');
  app.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');
    res.set('X-Content-Type-Options', 'nosniff');
    if (config.ADMIN_ORIGIN && req.get('Origin') === config.ADMIN_ORIGIN) {
      res.vary('Origin');
      res.set('Access-Control-Allow-Origin', config.ADMIN_ORIGIN);
      res.set('Access-Control-Allow-Headers', 'Authorization, Content-Type, Idempotency-Key');
      res.set('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
      if (req.method === 'OPTIONS') { res.sendStatus(204); return; }
    }
    next();
  });
  app.get('/health', (_req, res) => { res.json({ status: 'ok' }); });
  app.get('/ready', async (_req, res) => {
    try {
      if (!ready()) throw new Error();
      await db.command({ ping: 1 }, { timeoutMS: 2500 });
      res.json({ status: 'ready' });
    } catch { res.status(503).json({ status: 'unavailable' }); }
  });
  app.get('/webhooks/instagram', (req, res) => {
    const token = req.query['hub.verify_token'];
    const challenge = req.query['hub.challenge'];
    if (req.query['hub.mode'] !== 'subscribe' || typeof token !== 'string' ||
        !equal(token, config.META_VERIFY_TOKEN) || typeof challenge !== 'string' || !/^\d{1,100}$/.test(challenge)) {
      throw new HttpError(403, 'invalid_webhook_challenge');
    }
    res.type('text/plain').send(challenge);
  });
  app.post('/webhooks/instagram', express.raw({ type: 'application/json', limit: '256kb', inflate: false }), async (req, res) => {
    if (!Buffer.isBuffer(req.body) || !validSignature(req.body, req.get('X-Hub-Signature-256') ?? '', config.META_APP_SECRET)) {
      throw new HttpError(401, 'invalid_webhook_signature');
    }
    let payload;
    try { payload = JSON.parse(req.body.toString('utf8')); }
    catch { throw new HttpError(400, 'invalid_json'); }
    await enqueue(db, normalize(payload));
    res.sendStatus(200);
  });
  app.use(express.json({ limit: '32kb' }));
  const loginLimit = rateLimit({ windowMs: 15 * 60000, limit: 30, standardHeaders: 'draft-8', legacyHeaders: false });
  telegramRoutes(app, db, config, loginLimit, request);
  app.post('/api/auth/register', loginLimit, async (req, res) => {
    if (!equal(req.get('X-Bootstrap-Key') ?? '', config.BOOTSTRAP_KEY)) throw new HttpError(403, 'registration_requires_operator');
    const { email, password } = auth.parse(req.body);
    const salt = randomBytes(16).toString('hex');
    const _id = randomUUID();
    try { await table(db, 'users').insertOne({ _id, email, salt, passwordHash: await hash(password, salt), createdAt: new Date() }); }
    catch (error) { if (duplicate(error)) throw new HttpError(409, 'email_exists'); throw error; }
    res.status(201).json({ id: _id, email });
  });
  app.post('/api/auth/login', loginLimit, async (req, res) => {
    const { identifier, password } = z.union([
      z.object({ identifier: z.string().trim().min(1).max(254), password: z.string().min(12).max(128) }).strict(),
      auth.transform(({ email, password }) => ({ identifier: email, password }))
    ]).parse(req.body);
    const phone = /^\+?[\d ()-]+$/.test(identifier) ? normalizePhone(identifier) : null;
    const user = await table(db, 'users').findOne(phone ? { phone, phoneVerifiedAt: { $exists: true } } : { email: identifier.toLowerCase() });
    const passwordHash = await hash(password, user?.salt ?? '00000000000000000000000000000000');
    if (!user || !equal(user.passwordHash, passwordHash)) throw new HttpError(401, 'invalid_credentials');
    res.json(sessionFor(user, config));
  });
  app.get('/oauth/instagram/callback', loginLimit, async (req, res) => {
    const { state, code } = z.object({ state: z.string().max(2048), code: z.string().min(1).max(2048) }).parse(req.query);
    let claims;
    try { claims = jwt.verify(state, config.JWT_SECRET, { algorithms: ['HS256'], issuer: 'bizfly', audience: 'instagram-oauth' }); }
    catch { throw new HttpError(400, 'invalid_oauth_state'); }
    if (typeof claims === 'string' || !claims.jti || !claims.sub) throw new HttpError(400, 'invalid_oauth_state');
    const used = await table(db, 'oauth_states').findOneAndDelete({ _id: claims.jti, owner: claims.sub, expiresAt: { $gt: new Date() } });
    if (!used) throw new HttpError(400, 'invalid_oauth_state');
    const connection = await api.exchange(code);
    const accounts = table(db, 'instagram_accounts');
    const existing = await accounts.findOne({ _id: connection.id });
    if (existing && existing.owner !== claims.sub) throw new HttpError(409, 'account_linked');
    const now = new Date();
    try {
      await accounts.updateOne({ _id: connection.id, owner: claims.sub }, { $setOnInsert: { connected: false, createdAt: now } }, { upsert: true });
    } catch (error) { if (duplicate(error)) throw new HttpError(409, 'account_linked'); throw error; }
    await api.subscribe(connection.id, connection.token);
    await accounts.updateOne({ _id: connection.id, owner: claims.sub }, { $set: {
      username: connection.username, connected: true, tokenUpdatedAt: now, expiresAt: new Date(+now + connection.expiresIn * 1000),
      token: encrypt(connection.token, config.TOKEN_ENCRYPTION_KEY, connection.id)
    }, $unset: { refreshAfter: '' } });
    res.json({ id: connection.id, username: connection.username, connected: true });
  });

  const admin = express.Router();
  app.use('/api', admin);
  admin.use((req, res, next) => {
    const header = req.get('Authorization') ?? '';
    try {
      if (!header.startsWith('Bearer ')) throw new Error();
      const claims = jwt.verify(header.slice(7), config.JWT_SECRET, { algorithms: ['HS256'], issuer: 'bizfly' });
      if (typeof claims === 'string' || claims.purpose !== 'admin' || !claims.sub) throw new Error();
      res.locals.owner = claims.sub;
    } catch { throw new HttpError(401, 'invalid_token'); }
    next();
  });
  admin.use(rateLimit({ windowMs: 60000, limit: 180, keyGenerator: (_req, res) => res.locals.owner,
    standardHeaders: 'draft-8', legacyHeaders: false }));
  whatsappRoutes(admin, db, config, request);
  admin.use('/platform', async (_req, res, next) => {
    const user = await table(db, 'users').findOne({ _id: res.locals.owner });
    if (!user || accountProfile(user, config).role !== 'Super Admin') throw new HttpError(403, 'admin_required');
    next();
  });
  admin.get('/platform/users', async (req, res) => {
    const { limit, offset } = page.parse(req.query);
    const users = await table(db, 'users').find({}, { projection: {
      email: 1, name: 1, phone: 1, phoneVerifiedAt: 1, telegramUserId: 1
    } }).sort({ _id: 1 }).skip(offset).limit(limit).toArray();
    res.json(users.map(user => accountProfile(user, config)));
  });
  admin.get('/platform/overview', async (_req, res) => {
    const [users, verifiedUsers, instagramAccounts] = await Promise.all([
      table(db, 'users').countDocuments(),
      table(db, 'users').countDocuments({ phoneVerifiedAt: { $exists: true } }),
      table(db, 'instagram_accounts').countDocuments({ connected: true, owner: res.locals.owner })
    ]);
    res.json({ users, verifiedUsers, instagramAccounts, telegramVerification: telegramConfigured(config) });
  });
  admin.post('/instagram/oauth', async (_req, res) => {
    const owner = String(res.locals.owner);
    const nonce = randomUUID();
    const state = jwt.sign({}, config.JWT_SECRET, { algorithm: 'HS256', issuer: 'bizfly',
      audience: 'instagram-oauth', subject: owner, jwtid: nonce, expiresIn: '10m' });
    await table(db, 'oauth_states').insertOne({ _id: nonce, owner, expiresAt: new Date(Date.now() + 600000) });
    res.json({ url: api.authorization(state) });
  });
  admin.get('/accounts', async (req, res) => {
    const { limit, offset } = page.parse(req.query);
    res.json(await table(db, 'instagram_accounts').find({ owner: res.locals.owner }, { projection: { token: 0, refreshAfter: 0 } })
      .sort({ _id: 1 }).skip(offset).limit(limit).toArray());
  });

  const account = express.Router({ mergeParams: true });
  admin.use('/accounts/:accountId', account);
  account.use(async (req, res, next) => {
    const _id = id.parse(req.params.accountId);
    const linked = await table(db, 'instagram_accounts').findOne({ _id, owner: res.locals.owner });
    if (!linked) throw missing();
    res.locals.account = linked;
    next();
  });
  const accountId = (res: Response): string => res.locals.account._id;
  account.delete('/', async (_req, res) => {
    await table(db, 'instagram_accounts').updateOne({ _id: accountId(res) }, { $set: { connected: false }, $unset: { token: '' } });
    res.sendStatus(204);
  });
  account.post('/refresh', async (_req, res) => {
    if (!await refreshAccount(db, config, api, accountId(res), res.locals.owner)) throw new HttpError(409, 'token_refresh_unavailable');
    res.sendStatus(204);
  });

  for (const item of [
    { path: '/ai', collection: 'ai_settings', schema: settings, defaults },
    { path: '/rules', collection: 'automation_rules', schema: rules, defaults: ruleDefaults }
  ] as const) {
    account.get(item.path, async (_req, res) => {
      res.json({ ...item.defaults, ...await table(db, item.collection).findOne({ _id: accountId(res) }) });
    });
    account.patch(item.path, async (req, res) => {
      const update = item.schema.parse(req.body);
      if (!Object.keys(update).length) throw new HttpError(400, 'empty_update');
      const value = await table(db, item.collection).findOneAndUpdate({ _id: accountId(res) }, { $set: update },
        { upsert: true, returnDocument: 'after' });
      res.json({ ...item.defaults, ...value });
    });
  }
  account.get('/products', async (req, res) => {
    const { limit, offset } = page.parse(req.query);
    res.json(await table(db, 'products').find({ account: accountId(res) }).sort({ _id: 1 }).skip(offset).limit(limit).toArray());
  });
  account.post('/products', async (req, res) => {
    const value = { ...product.parse(req.body), _id: randomUUID(), account: accountId(res) };
    await table(db, 'products').insertOne(value);
    res.status(201).json(value);
  });
  account.put('/products/:id', async (req, res) => {
    const updated = await table(db, 'products').findOneAndUpdate({ _id: id.parse(req.params.id), account: accountId(res) },
      { $set: product.parse(req.body) }, { returnDocument: 'after' });
    if (!updated) throw missing();
    res.json(updated);
  });
  account.delete('/products/:id', async (req, res) => {
    const removed = await table(db, 'products').deleteOne({ _id: id.parse(req.params.id), account: accountId(res) });
    if (!removed.deletedCount) throw missing();
    res.sendStatus(204);
  });

  account.get('/conversations', async (req, res) => {
    const { limit, offset } = page.parse(req.query);
    res.json(await table(db, 'conversations').find({ account: accountId(res) }).sort({ updatedAt: -1, _id: 1 }).skip(offset).limit(limit).toArray());
  });
  const getConversation = async (req: Request, res: Response) => {
    const result = await table(db, 'conversations').findOne({ _id: id.parse(req.params.id), account: accountId(res) });
    if (!result) throw missing();
    return result;
  };
  account.get('/conversations/:id/messages', async (req, res) => {
    const conversation = await getConversation(req, res);
    const { limit, offset } = page.parse(req.query);
    res.json(await table(db, 'messages').find({ conversation: conversation._id, account: accountId(res) })
      .sort({ createdAt: -1, _id: 1 }).skip(offset).limit(limit).toArray());
  });
  account.patch('/conversations/:id', async (req, res) => {
    const conversation = await getConversation(req, res);
    const { paused } = z.object({ paused: z.boolean() }).strict().parse(req.body);
    await table(db, 'conversations').updateOne({ _id: conversation._id }, { $set: { paused, handoff: false, updatedAt: new Date() } });
    res.sendStatus(204);
  });
  account.post('/conversations/:id/messages', async (req, res) => {
    const conversation = await getConversation(req, res);
    const { text } = z.object({ text: z.string().trim().min(1).max(900) }).strict().parse(req.body);
    const key = z.string().regex(/^[a-zA-Z0-9_-]{16,100}$/).parse(req.get('Idempotency-Key'));
    const messageId = JSON.stringify(['admin', conversation._id, key]);
    const messages = table(db, 'messages');
    const existing = await messages.findOne({ _id: messageId });
    if (existing && existing.text !== text) throw new HttpError(409, 'idempotency_conflict');
    if (existing?.status === 'sent') { res.json({ id: messageId }); return; }
    const linked = res.locals.account;
    if (!linked.connected || !permitted(+conversation.lastInboundAt, day)) throw new HttpError(409, 'messaging_window_closed');
    await table(db, 'conversations').updateOne({ _id: conversation._id }, { $set: { paused: true, handoff: false, updatedAt: new Date() } });
    if (!await sendOnce(db, messageId, { account: linked._id, conversation: conversation._id, text, operator: true }, () =>
      api.direct(linked._id, decrypt(linked.token, config.TOKEN_ENCRYPTION_KEY, linked._id), { id: conversation.sender }, text))) {
      throw new HttpError(409, 'delivery_requires_review');
    }
    res.status(201).json({ id: messageId });
  });
  account.get('/comments', async (req, res) => {
    const { limit, offset } = page.parse(req.query);
    res.json(await table(db, 'comments').find({ account: accountId(res) }).sort({ createdAt: -1, _id: 1 }).skip(offset).limit(limit).toArray());
  });
  account.get('/stats', async (req, res) => {
    const period = z.enum(['day', 'week', 'month']).default('day').parse(req.query.period);
    const now = new Date();
    const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), period === 'month' ? 1 : now.getUTCDate()));
    if (period === 'week') start.setUTCDate(start.getUTCDate() - (start.getUTCDay() + 6) % 7);
    const account = accountId(res);
    const [repliedComments, inboundMessages, usage, failedJobs] = await Promise.all([
      table(db, 'comments').countDocuments({ account, repliedAt: { $gte: start, $lte: now } }),
      table(db, 'messages').countDocuments({ account, direction: 'inbound', createdAt: { $gte: start, $lte: now } }),
      table(db, 'ai_usage').aggregate([
        { $match: { account, createdAt: { $gte: start, $lte: now } } },
        { $group: { _id: null, inputTokens: { $sum: '$input' }, outputTokens: { $sum: '$output' }, costMicroUsd: { $sum: '$costMicroUsd' },
          unresolvedMicroUsd: { $sum: { $cond: [{ $eq: [{ $type: '$charged' }, 'missing'] }, '$reservedMicroUsd', 0] } } } },
        { $project: { _id: 0 } }
      ]).next(),
      table(db, 'webhook_events').countDocuments({ account, status: 'failed', createdAt: { $gte: start, $lte: now } })
    ]);
    res.json({ period, start, end: now, repliedComments, inboundMessages, failedJobs,
      usage: usage ?? { inputTokens: 0, outputTokens: 0, costMicroUsd: 0, unresolvedMicroUsd: 0 } });
  });
  app.use((_req, res) => { res.status(404).json({ error: 'not_found' }); });
  app.use(async (error: unknown, _req: Request, res: Response, _next: express.NextFunction) => {
    if (res.headersSent) return;
    if (error instanceof HttpError) { res.status(error.status).json({ error: error.code }); return; }
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: 'validation_failed', fields: error.issues.map(issue => issue.path.join('.')) }); return;
    }
    const status = (error as { status?: number }).status;
    if (status === 413 || status === 415 || (error instanceof SyntaxError && status === 400)) {
      res.status(status).json({ error: 'invalid_body' }); return;
    }
    await logError(db, 'http', error).catch(() => console.error('HTTP error logging failed'));
    res.status(status === 429 ? 429 : 500).json({ error: status === 429 ? 'provider_rate_limited' : 'internal_error' });
  });
  return app;
}
