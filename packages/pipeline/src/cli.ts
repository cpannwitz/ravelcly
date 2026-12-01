import { readFile } from 'node:fs/promises';
import { createDb } from '@stagepoi/db';
import { loadRegistry, type Registry } from './registry.ts';
import { startTracing } from './tracing.ts';
import { dedupeListings, extractFetches, fetchSources, runPipeline, type Fetcher, type FetchOutcome } from './pipeline.ts';

// The pipeline adds politeness, robots/TDM checks and conditional requests in front of plain fetch.
const fetcher: Fetcher = fetch;
const report = (outcomes: FetchOutcome[]) =>
  outcomes.length
    ? console.table(outcomes)
    : console.log('Nothing fetched: no active Source matched, or each was already fetched today (UTC).');

const commands = {
  seed: async (db) => {
    const file = new URL('../../../registry/venues.json', import.meta.url);
    await loadRegistry(db, JSON.parse(await readFile(file, 'utf8')) as Registry);
  },
  // `fetch <source slug>` fetches just that Source, for debugging; the once-a-day limit still applies
  // (docs/legal/venue-websites.md forbids more).
  fetch: async (db, source) => report(await fetchSources({ db, fetcher }, { source })),
  extract: (db) => extractFetches({ db }),
  dedupe: (db) => dedupeListings({ db }),
  run: async (db) => report(await runPipeline({ db, fetcher })),
} satisfies Record<string, (db: ReturnType<typeof createDb>, arg?: string) => Promise<void>>;

const name = process.argv[2];
if (!name || !(name in commands)) {
  console.error(`usage: cli <${Object.keys(commands).join('|')}> [source slug]`);
  process.exit(1);
}
const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL is not set');

const shutdownTracing = startTracing();
const db = createDb(url);
try {
  await commands[name as keyof typeof commands](db, process.argv[3]);
} finally {
  await db.destroy();
  await shutdownTracing?.(); // flushes pending traces; a short-lived CLI loses them otherwise
}
