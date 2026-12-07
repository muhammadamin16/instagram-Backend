import type { Db, Document } from 'mongodb';

export const collections = [
  'users', 'instagram_accounts', 'conversations', 'messages', 'comments', 'products',
  'ai_settings', 'ai_usage', 'automation_rules', 'webhook_events', 'error_logs', 'ai_budgets', 'oauth_states', 'telegram_registrations', 'whatsapp_connections'
] as const;
type CollectionName = typeof collections[number];
// MongoDB natural keys are strings across the application.
export const table = (db: Db, name: CollectionName) => db.collection<Document & { _id: string }>(name);

export async function prepare(db: Db) {
  for (const name of collections) {
    try { await db.createCollection(name); }
    catch (error) {
      if ((error as { code?: number }).code !== 48) throw error;
    }
  }
  await Promise.all([
    table(db, 'users').createIndex({ email: 1 }, { unique: true }),
    table(db, 'users').createIndex({ phone: 1 }, { unique: true, partialFilterExpression: { phone: { $type: 'string' } } }),
    table(db, 'telegram_registrations').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    table(db, 'telegram_registrations').createIndex({ telegramUserId: 1, startedAt: -1 }),
    table(db, 'instagram_accounts').createIndex({ owner: 1 }),
    table(db, 'conversations').createIndex({ account: 1, updatedAt: -1 }),
    table(db, 'messages').createIndex({ conversation: 1, createdAt: -1 }),
    table(db, 'messages').createIndex({ account: 1, providerId: 1 }),
    table(db, 'comments').createIndex({ account: 1, repliedAt: -1 }),
    table(db, 'products').createIndex({ account: 1, active: 1 }),
    table(db, 'ai_usage').createIndex({ account: 1, createdAt: -1 }),
    table(db, 'webhook_events').createIndex({ status: 1, availableAt: 1, leaseUntil: 1 }),
    table(db, 'webhook_events').createIndex({ account: 1, createdAt: -1 }),
    table(db, 'oauth_states').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 })
  ]);
}

export function duplicate(error: unknown) {
  return (error as { code?: number })?.code === 11000;
}
