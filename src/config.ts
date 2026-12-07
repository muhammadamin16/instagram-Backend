import 'dotenv/config';
import { z } from 'zod';
import { createCipheriv, createDecipheriv, randomBytes, timingSafeEqual } from 'node:crypto';

export function loadConfig(env = process.env) {
  return z.object({
    PORT: z.coerce.number().int().positive().default(3000),
    MONGODB_URI: z.string().min(1),
    MONGODB_DATABASE: z.string().regex(/^[a-zA-Z0-9_-]+$/).default('bizfly'),
    JWT_SECRET: z.string().min(32),
    TOKEN_ENCRYPTION_KEY: z.string().regex(/^[a-fA-F0-9]{64}$/),
    BOOTSTRAP_KEY: z.string().min(32),
    META_APP_ID: z.string().min(1),
    META_APP_SECRET: z.string().min(1),
    META_VERIFY_TOKEN: z.string().min(16),
    META_REDIRECT_URI: z.url(),
    META_API_VERSION: z.string().regex(/^v\d+\.0$/),
    ANTHROPIC_API_KEY: z.string().min(1),
    CLAUDE_MODEL: z.string().min(1).default('claude-haiku-4-5-20251001'),
    CLAUDE_INPUT_MICROUSD_PER_TOKEN: z.coerce.number().positive().default(1),
    CLAUDE_OUTPUT_MICROUSD_PER_TOKEN: z.coerce.number().positive().default(5),
    TELEGRAM_BOT_TOKEN: z.string().regex(/^\d+:[A-Za-z0-9_-]+$/).optional(),
    TELEGRAM_BOT_USERNAME: z.string().regex(/^[A-Za-z][A-Za-z0-9_]{4,31}$/).optional(),
    TELEGRAM_WEBHOOK_SECRET: z.string().regex(/^[A-Za-z0-9_-]{16,256}$/).optional(),
    SUPER_ADMIN_PHONE: z.string().regex(/^\+[1-9]\d{9,14}$/).optional(),
    ADMIN_ORIGIN: z.url().optional()
  }).parse(env);
}

export type Config = ReturnType<typeof loadConfig>;
export function equal(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

export function encrypt(value: string, key: string, account: string) {
  const nonce = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', Buffer.from(key, 'hex'), nonce);
  cipher.setAAD(Buffer.from(account));
  const ciphertext = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
  return [nonce, cipher.getAuthTag(), ciphertext].map(part => part.toString('hex')).join('.');
}

export function decrypt(value: string, key: string, account: string) {
  const [nonce, tag, ciphertext] = value.split('.').map(part => Buffer.from(part, 'hex'));
  const decipher = createDecipheriv('aes-256-gcm', Buffer.from(key, 'hex'), nonce);
  decipher.setAAD(Buffer.from(account));
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8');
}
