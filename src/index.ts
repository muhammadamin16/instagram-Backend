import { setTimeout as sleep } from 'node:timers/promises';
import { MongoClient } from 'mongodb';
import { loadConfig } from './config.js';
import { prepare } from './db.js';
import { providers } from './providers.js';
import { createApp } from './app.js';
import { refreshDue, workOne } from './worker.js';

async function main() {
  const config = loadConfig();
  const client = new MongoClient(config.MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
  await client.connect();
  const db = client.db(config.MONGODB_DATABASE);
  await prepare(db);
  const api = providers(config);
  let stopping = false;
  let lastWorkerCheck = Date.now();
  const server = createApp(db, config, api, () => !stopping && Date.now() - lastWorkerCheck < 120000)
    .listen(config.PORT, '0.0.0.0', () => console.info(`BizFly AI listening on ${config.PORT}`));
  async function run(tick: () => Promise<boolean>, interval: number, label: string) {
    while (!stopping) {
      try { if (await tick()) continue; }
      catch { console.error(`${label} tick failed`); }
      await sleep(interval, undefined, { signal: abort.signal }).catch(() => {});
    }
  }
  const abort = new AbortController();
  const worker = run(async () => {
    const worked = await workOne(db, config, api);
    lastWorkerCheck = Date.now();
    return worked;
  }, 750, 'queue');
  const refresh = run(async () => { await refreshDue(db, config, api); return false; }, 300000, 'refresh');
  async function shutdown() {
    if (stopping) return;
    stopping = true;
    abort.abort();
    const deadline = setTimeout(() => process.exit(1), 25000).unref();
    const closed = new Promise<void>(resolve => server.close(() => resolve()));
    await Promise.all([closed, worker, refresh]);
    await client.close();
    clearTimeout(deadline);
  }
  process.once('SIGTERM', () => void shutdown());
  process.once('SIGINT', () => void shutdown());
  server.on('error', () => { console.error('HTTP listener failed'); process.exitCode = 1; void shutdown(); });
}

main().catch(error => {
  console.error('Startup failed', error instanceof Error ? error.name : 'unknown');
  process.exit(1);
});
