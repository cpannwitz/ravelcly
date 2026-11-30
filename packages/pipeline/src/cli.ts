import { readFile } from 'node:fs/promises';
import { createDb } from '@stagepoi/db';
import { loadRegistry, type Registry } from './registry.ts';
import { startTracing } from './tracing.ts';
import { dedupeListings, extractFetches, fetchSources, runPipeline, type Fetcher } from './pipeline.ts';

const USER_AGENT = 'Stagepoi/0.1 (+https://github.com/cpannwitz/stagepoi)';
// shortcut: no robots/TDM checks, per-host delay or conditional requests yet; they land with polite fetching (#3).
const fetcher: Fetcher = (url) => fetch(url, { headers: { 'user-agent': USER_AGENT } });

const commands = {
  seed: async (db) => {
    const file = new URL('../../../registry/venues.json', import.meta.url);
    await loadRegistry(db, JSON.parse(await readFile(file, 'utf8')) as Registry);
  },
  fetch: (db) => fetchSources({ db, fetcher }),
  extract: (db) => extractFetches({ db }),
  dedupe: (db) => dedupeListings({ db }),
  run: (db) => runPipeline({ db, fetcher }),
} satisfies Record<string, (db: ReturnType<typeof createDb>) => Promise<void>>;

const name = process.argv[2];
if (!name || !(name in commands)) {
  console.error(`usage: cli <${Object.keys(commands).join('|')}>`);
  process.exit(1);
}
const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL is not set');

const shutdownTracing = startTracing();
const db = createDb(url);
try {
  await commands[name as keyof typeof commands](db);
} finally {
  await db.destroy();
  await shutdownTracing?.(); // flushes pending traces; a short-lived CLI loses them otherwise
}
