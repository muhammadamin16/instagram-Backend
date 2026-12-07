import type { Router } from 'express';
import type { Db } from 'mongodb';
import { z } from 'zod';
import { encrypt, type Config } from './config.js';
import { table } from './db.js';
import { HttpError } from './telegram-auth.js';

const connection = z.object({
  phoneNumberId: z.string().regex(/^\d{5,30}$/),
  accessToken: z.string().min(16).max(4096).regex(/^[A-Za-z0-9_.|-]+$/)
}).strict();

const details = z.object({
  id: z.string(), display_phone_number: z.string().min(1), verified_name: z.string().optional()
});

export function whatsappRoutes(router: Router, db: Db, config: Config, request: typeof fetch = fetch) {
  const accounts = table(db, 'whatsapp_connections');
  router.get('/integrations/whatsapp', async (_req, res) => {
    const account = await accounts.findOne({ _id: res.locals.owner }, {
      projection: { _id: 0, token: 0 }
    });
    res.json({ connection: account });
  });
  router.put('/integrations/whatsapp', async (req, res) => {
    const { phoneNumberId, accessToken } = connection.parse(req.body);
    const owner = String(res.locals.owner);
    const result = await request(
      `https://graph.facebook.com/${config.META_API_VERSION}/${phoneNumberId}?fields=id,display_phone_number,verified_name`,
      { headers: { Authorization: `Bearer ${accessToken}` }, signal: AbortSignal.timeout(8000), redirect: 'error' }
    ).catch(() => null);
    if (!result || result.status >= 500 || result.status === 429) throw new HttpError(502, 'whatsapp_unavailable');
    const profile = details.safeParse(await result.json().catch(() => null));
    if (!result.ok || !profile.success || profile.data.id !== phoneNumberId) {
      throw new HttpError(400, 'whatsapp_credentials_rejected');
    }
    const record = {
      phoneNumberId, displayPhone: profile.data.display_phone_number,
      name: profile.data.verified_name ?? '', verifiedAt: new Date()
    };
    await accounts.updateOne({ _id: owner }, {
      $set: { ...record, token: encrypt(accessToken, config.TOKEN_ENCRYPTION_KEY, `whatsapp:${owner}`) }
    }, { upsert: true });
    res.json({ connection: record });
  });
  router.delete('/integrations/whatsapp', async (_req, res) => {
    await accounts.deleteOne({ _id: res.locals.owner });
    res.sendStatus(204);
  });
}
