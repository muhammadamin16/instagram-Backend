import { createHmac, randomBytes, randomUUID, scrypt as derive } from 'node:crypto';
import { promisify } from 'node:util';
import type { RequestHandler, Router } from 'express';
import type { Db, Document } from 'mongodb';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { equal, type Config } from './config.js';
import { duplicate, table } from './db.js';

export class HttpError extends Error {
  constructor(public status: number, public code: string) { super(code); }
}

const scrypt = promisify(derive);

export async function hash(password: string, salt: string) {
  return (await scrypt(password, salt, 64) as Buffer).toString('hex');
}

export function normalizePhone(input: string) {
  const digits = input.replace(/[ +()-]/g, '');
  if (/^\d{9}$/.test(digits)) return '+998' + digits;
  return /^\d{10,15}$/.test(digits) ? '+' + digits : null;
}

export function accountProfile(user: Document, config: Config) {
  const adminPhone = config.SUPER_ADMIN_PHONE && normalizePhone(config.SUPER_ADMIN_PHONE);
  const verified = Boolean(user.phoneVerifiedAt && user.telegramUserId);
  return {
    id: String(user._id), email: String(user.email),
    name: user.name ?? String(user.email).split('@')[0],
    role: verified && adminPhone && user.phone === adminPhone ? 'Super Admin' : 'Owner',
    phoneVerified: verified
  };
}

export function sessionFor(user: Document, config: Config) {
  const token = jwt.sign({ purpose: 'admin' }, config.JWT_SECRET, {
    algorithm: 'HS256', subject: String(user._id), expiresIn: '1h', issuer: 'bizfly'
  });
  return { token, expiresIn: 3600, user: accountProfile(user, config) };
}

const registration = z.object({
  name: z.string().trim().min(2).max(80), surname: z.string().trim().min(2).max(80),
  email: z.email().max(254).transform(value => value.toLowerCase()),
  password: z.string().min(12).max(128), phone: z.string().regex(/^\+?[\d ()-]{7,24}$/)
}).strict();
const verification = z.object({ challenge: z.uuid(), code: z.string().regex(/^\d{8}$/) }).strict();
const telegramMessage = z.object({
  message: z.object({
    from: z.object({ id: z.number().int().positive() }),
    chat: z.object({ id: z.number().int().positive(), type: z.literal('private') }),
    text: z.string().optional(),
    contact: z.object({ user_id: z.number().int().positive().optional(), phone_number: z.string().max(30) }).optional()
  })
});

export function telegramConfigured(config: Config) {
  return Boolean(config.TELEGRAM_BOT_TOKEN && config.TELEGRAM_BOT_USERNAME && config.TELEGRAM_WEBHOOK_SECRET);
}

function verificationCode(config: Config, challenge: string, telegramUserId: number) {
  const digest = createHmac('sha256', config.JWT_SECRET).update(`telegram-signup:${challenge}:${telegramUserId}`).digest();
  return (digest.readUInt32BE(0) % 100000000).toString().padStart(8, '0');
}

export function telegramRoutes(
  app: Router,
  db: Db,
  config: Config,
  rateLimit: RequestHandler,
  request: typeof fetch = fetch
) {
  const challenges = table(db, 'telegram_registrations');
  const users = table(db, 'users');
  function requireTelegram() {
    if (!telegramConfigured(config)) throw new HttpError(503, 'telegram_registration_unavailable');
  }
  async function send(chat: number, text: string, replyMarkup?: object) {
    const result = await request(`https://api.telegram.org/bot${config.TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chat, text, reply_markup: replyMarkup }),
      redirect: 'error', signal: AbortSignal.timeout(5000)
    }).catch(() => null);
    const body = result?.ok ? await result.json().catch(() => null) : null;
    if (body?.ok !== true) throw new HttpError(502, 'telegram_delivery_failed');
  }

  app.post('/api/auth/register/telegram', rateLimit, async (req, res) => {
    requireTelegram();
    const data = registration.parse(req.body);
    const phone = normalizePhone(data.phone);
    if (!phone) throw new HttpError(400, 'invalid_phone');
    if (await users.findOne({ $or: [{ email: data.email }, { phone }] }, { projection: { _id: 1 } })) {
      throw new HttpError(409, 'account_exists');
    }
    const challenge = randomUUID();
    const salt = randomBytes(16).toString('hex');
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
    await challenges.insertOne({
      _id: challenge, email: data.email, name: `${data.name} ${data.surname}`, phone,
      passwordHash: await hash(data.password, salt), salt, expiresAt, attempts: 0
    });
    const url = new URL(`https://t.me/${config.TELEGRAM_BOT_USERNAME}`);
    url.searchParams.set('start', challenge);
    res.status(201).json({ challenge, url: url.href, expiresAt });
  });

  app.post('/webhooks/telegram', async (req, res) => {
    requireTelegram();
    if (!equal(req.get('X-Telegram-Bot-Api-Secret-Token') ?? '', config.TELEGRAM_WEBHOOK_SECRET!)) {
      throw new HttpError(401, 'invalid_webhook_signature');
    }
    const parsed = telegramMessage.safeParse(req.body);
    if (!parsed.success) { res.sendStatus(204); return; }
    const message = parsed.data.message;
    const sender = message.from.id;
    const now = new Date();
    if (message.chat.id !== sender) { res.sendStatus(204); return; }
    const start = /^\/start ([a-f0-9-]{36})$/i.exec(message.text ?? '');
    if (start) {
      const found = await challenges.findOneAndUpdate({
        _id: start[1], expiresAt: { $gt: now }, consumedAt: { $exists: false },
        $or: [{ telegramUserId: { $exists: false } }, { telegramUserId: sender }]
      }, { $set: { telegramUserId: sender, startedAt: now } });
      if (!found) await send(sender, 'Havola eskirgan. BizFlow saytidan yangi tasdiqlash havolasini oling.');
      else await send(sender, 'BizFlow akkauntini tasdiqlash uchun o‘z raqamingizni ulashing. Kodni faqat o‘zingiz ochgan BizFlow sahifasiga kiriting.', {
        keyboard: [[{ text: 'Telefon raqamimni ulashish', request_contact: true }]],
        resize_keyboard: true, one_time_keyboard: true
      });
    } else if (message.contact) {
      const pending = await challenges.findOne({
        telegramUserId: sender, expiresAt: { $gt: now }, consumedAt: { $exists: false }
      }, { sort: { startedAt: -1 } });
      if (pending && message.contact.user_id === sender && normalizePhone(message.contact.phone_number) === pending.phone) {
        const result = await challenges.updateOne({
          _id: pending._id, telegramUserId: sender, expiresAt: { $gt: now }, consumedAt: { $exists: false }
        }, { $set: { phoneVerifiedAt: now } });
        if (result.matchedCount) await send(sender, `BizFlow tasdiqlash kodi: ${verificationCode(config, pending._id, sender)}. Uni hech kimga yubormang.`, { remove_keyboard: true });
      } else {
        await send(sender, 'Raqam mos kelmadi. BizFlow’dan berilgan havolani ochib, aynan o‘z raqamingizni ulashing.');
      }
    }
    res.sendStatus(204);
  });

  app.post('/api/auth/register/telegram/verify', rateLimit, async (req, res) => {
    requireTelegram();
    const { challenge, code } = verification.parse(req.body);
    const now = new Date();
    const record = await challenges.findOneAndUpdate({
      _id: challenge, expiresAt: { $gt: now }, phoneVerifiedAt: { $exists: true },
      attempts: { $lt: 5 }, consumedAt: { $exists: false }
    }, { $inc: { attempts: 1 } });
    if (!record || !equal(verificationCode(config, challenge, record.telegramUserId), code)) {
      throw new HttpError(400, 'invalid_or_expired_verification');
    }
    const user = {
      _id: challenge, email: record.email, name: record.name, phone: record.phone,
      salt: record.salt, passwordHash: record.passwordHash,
      phoneVerifiedAt: record.phoneVerifiedAt, telegramUserId: record.telegramUserId, createdAt: now
    };
    const claimed = await challenges.updateOne({
      _id: challenge, consumedAt: { $exists: false }, expiresAt: { $gt: now }
    }, { $set: { consumedAt: now } });
    if (!claimed.modifiedCount) throw new HttpError(400, 'invalid_or_expired_verification');
    try { await users.insertOne(user); }
    catch (error) {
      if (duplicate(error)) throw new HttpError(409, 'account_exists');
      await challenges.updateOne({ _id: challenge, consumedAt: now }, { $unset: { consumedAt: '' } });
      throw error;
    }
    res.status(201).json(sessionFor(user, config));
  });
}
