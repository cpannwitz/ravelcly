import { readFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { createDb } from '@stagepoi/db';
import { loadRegistry, type Registry } from './registry.ts';
import { startTracing } from './tracing.ts';
import { pinnedFetches, retireSource } from './retention.ts';
import { openRouterModel } from './llm.ts';
import { importNewsletters, r2Bucket } from './newsletters.ts';
import {
  classifyListings,
  dedupeListings,
  extractFetches,
  fetchSources,
  reextractFetches,
  runPipeline,
  type Fetcher,
  type FetchOutcome,
  type RunSummary,
} from './pipeline.ts';

// The pipeline adds politeness, robots/TDM checks and conditional requests in front of plain fetch.
const fetcher: Fetcher = fetch;
// Without OPENROUTER_API_KEY, `html_llm` Sources and the is-music check wait, and nothing new becomes a Concert.
const model = openRouterModel();
if (!model) console.warn('OPENROUTER_API_KEY is not set: no Listing is classified, so no new Concerts this time.');
// Without the R2 keys, newsletters wait in the bucket (90 days at most).
const bucket = r2Bucket();
if (!bucket) console.warn('R2_ACCOUNT_ID, R2_ACCESS_KEY_ID or R2_SECRET_ACCESS_KEY is not set: newsletters are not imported.');
const report = (outcomes: FetchOutcome[]) =>
  outcomes.length
    ? console.table(outcomes)
    : console.log('Nothing fetched: no active Source matched, or each was already fetched today (UTC).');

const summarize = ({ sources, failures, listings, concerts, llmCostUsd }: RunSummary) => {
  const fetched = sources.stored + sources.unchanged + sources.failed + sources.blocked;
  console.log(`Sources:  ${fetched} fetched (${sources.stored} new, ${sources.unchanged} unchanged, ${sources.failed} failed, ${sources.blocked} blocked)`);
  console.log(`Listings: ${listings.created} created, ${listings.failed} failed, ${listings.unclassified} not yet classified as music or not, ${listings.unparsedTimeText} with a time in their text that couldn't be read`);
  console.log(`Concerts: ${concerts.new} new, ${concerts.updated} updated, ${concerts.needingReview} needing review in total`);
  console.log(`LLM cost: $${llmCostUsd.toFixed(2)}`);
  if (failures.length) console.table(failures);
};

const commands = {
  seed: async (db) => {
    const file = new URL('../../../registry/venues.json', import.meta.url);
    await loadRegistry(db, JSON.parse(await readFile(file, 'utf8')) as Registry);
  },
  // `fetch <source slug>` fetches just that Source, for debugging; the once-a-day limit still applies
  // (docs/legal/venue-websites.md forbids more).
  fetch: async (db, [source]) => report(await fetchSources({ db, fetcher }, { source })),
  // Imports the newsletters waiting in R2 as Fetches, without extracting them.
  newsletters: async (db) => {
    if (!bucket) throw new Error('newsletters needs the R2 keys');
    report(await importNewsletters({ db, bucket }));
  },
  extract: async (db) => {
    await extractFetches({ db, model });
    await classifyListings({ db, model });
  },
  dedupe: (db) => dedupeListings({ db, model }),
  // `reextract --source <slug>` and/or `--failed`: re-reads stored Fetches after a reader or config fix, then dedupes.
  reextract: async (db, args) => {
    const { values } = parseArgs({ args, options: { source: { type: 'string' }, failed: { type: 'boolean' } } });
    if (!values.source && !values.failed) throw new Error('reextract needs --source <slug> and/or --failed');
    await reextractFetches({ db, model }, values);
  },
  // fetch → extract → dedupe, then deletes unpinned Fetches older than 90 days. Cron runs this (README).
  // Exits non-zero when a Source failed or was blocked (it needs a look), after every other Source has run.
  run: async (db) => {
    const summary = await runPipeline({ db, fetcher, model, bucket });
    summarize(summary);
    if (summary.failures.length) process.exitCode = 1;
  },
  // `retire <source slug>`: stops fetching a Source and deletes all its Fetches (ADR 0005).
  retire: async (db, [source]) => {
    if (!source) throw new Error('retire needs a source slug');
    await db.transaction().execute((tx) => retireSource({ db: tx }, source));
  },
  // The pinned eval set, for its 6-monthly review.
  pinned: async (db) => console.table(await pinnedFetches({ db })),
} satisfies Record<string, (db: ReturnType<typeof createDb>, args: string[]) => Promise<void>>;

const name = process.argv[2];
if (!name || !(name in commands)) {
  console.error(`usage: cli <${Object.keys(commands).join('|')}> [source slug | --source <slug> --failed]`);
  process.exit(1);
}
const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL is not set');

const shutdownTracing = startTracing();
const db = createDb(url);
try {
  await commands[name as keyof typeof commands](db, process.argv.slice(3));
} finally {
  await db.destroy();
  await shutdownTracing?.(); // flushes pending traces; a short-lived CLI loses them otherwise
}
