import { afterAll, beforeEach, expect, it } from 'vitest';
import { sql } from 'kysely';
import { MockLanguageModelV4 } from 'ai/test';
import { createDb } from '@stagepoi/db';
import { testDatabaseUrl } from '@stagepoi/db/test-global-setup';
import { loadRegistry, type Registry } from './registry.ts';
import { importNewsletters, type NewsletterBucket } from './newsletters.ts';
import { runPipeline, type Fetcher } from './pipeline.ts';
import { retireSource } from './retention.ts';

const db = createDb(testDatabaseUrl);
afterAll(() => db.destroy());
beforeEach(async () => {
  await sql`TRUNCATE venue_candidate_source, venue_candidate, ticket_offer, concert_pair, external_link, concert_artist, artist, listing, concert, "fetch", source, venue, city`.execute(db);
});

const registry: Registry = {
  cities: [
    {
      slug: 'dresden',
      name: 'Dresden',
      country: 'DE',
      timeZone: 'Europe/Berlin',
      venues: [
        {
          slug: 'scheune',
          name: 'Scheune',
          sources: [
            {
              slug: 'scheune-newsletter',
              format: 'newsletter',
              url: 'mailto:newsletters+scheune@stagepoi.com',
              sourceRank: 'venue',
              language: 'de',
              licenceClass: 'open',
              config: { senders: ['news@scheune.test'] },
            },
          ],
        },
      ],
    },
  ],
};

const raw = (to: string, from = 'Scheune <News@Scheune.test>') =>
  [
    `From: ${from}`,
    `To: ${to}`,
    'Message-ID: <42@scheune.test>',
    'Subject: Programm Dezember',
    'Content-Type: text/html; charset=utf-8',
    '',
    '<p>Sa 12.12. 20 Uhr: The Testers</p><p>Abmelden</p>',
  ].join('\r\n');

/** One R2 object as the Email Worker stores it (packages/email-worker). */
const email = (to = 'newsletters+scheune@stagepoi.com', from?: string) => ({
  metadata: {
    recipient: to,
    sender: 'bounce-123@mailer.test',
    from: from ?? 'Scheune <News@Scheune.test>',
    'message-id': '<42@scheune.test>',
    'arrived-at': '2026-12-01T06:00:00.000Z',
  },
  body: raw(to, from),
});

/** A fake R2 bucket over the S3 API: the listing with each object's metadata, its body, deletes. */
function fakeBucket(objects: Record<string, ReturnType<typeof email>>) {
  const store = new Map(Object.entries(objects));
  const bucket: NewsletterBucket = {
    list: async () => [...store].map(([key, o]) => ({ key, metadata: o.metadata })),
    get: async (key) => store.get(key)!.body,
    delete: async (key) => void store.delete(key),
  };
  return { bucket, store };
}

const fetches = () =>
  db.selectFrom('fetch').innerJoin('source', 'source.id', 'fetch.source_id').select(['source.slug', 'fetch.url', 'fetch.body', 'fetch.fetched_at', 'fetch.content_type', 'fetch.error']).execute();

it('imports each email as a Fetch of the Source its +tag names, then deletes it from R2', async () => {
  await loadRegistry(db, registry);
  const { bucket, store } = fakeBucket({ 'a.eml': email('Newsletters+Scheune@stagepoi.com') });

  expect(await importNewsletters({ db, bucket })).toEqual([{ source: 'scheune-newsletter', outcome: 'stored' }]);

  expect(await fetches()).toEqual([
    {
      slug: 'scheune-newsletter',
      url: 'mid:42@scheune.test',
      body: raw('Newsletters+Scheune@stagepoi.com'),
      fetched_at: new Date('2026-12-01T06:00:00Z'), // when it arrived, for dates without a year
      content_type: 'message/rfc822',
      error: null,
    },
  ]);
  expect(store.size).toBe(0);
});

it('keeps an email whose +tag matches no Source in R2, and flags it', async () => {
  await loadRegistry(db, registry);
  const { bucket, store } = fakeBucket({ 'a.eml': email('newsletters+typo@stagepoi.com') });

  expect(await importNewsletters({ db, bucket })).toEqual([
    { source: 'newsletters+typo@stagepoi.com', outcome: 'failed', error: expect.stringContaining('no newsletter Source') },
  ]);
  expect(await fetches()).toEqual([]);
  expect(store.size).toBe(1);
});

it("holds a sender's newsletters in R2 until its footer was checked for a TDM reservation", async () => {
  await loadRegistry(db, registry);
  const { bucket, store } = fakeBucket({ 'a.eml': email(undefined, 'Scheune Tickets <tickets@scheune.test>') });

  expect(await importNewsletters({ db, bucket })).toEqual([
    { source: 'scheune-newsletter', outcome: 'failed', error: expect.stringContaining('tickets@scheune.test') },
  ]);
  expect(await fetches()).toEqual([]);
  expect(store.size).toBe(1);
});

it('imports the other emails when one cannot be read', async () => {
  await loadRegistry(db, registry);
  const { bucket, store } = fakeBucket({ 'a.eml': email(), 'b.eml': { ...email(), metadata: { ...email().metadata, 'message-id': '<43@scheune.test>' } } });
  const get = bucket.get;
  bucket.get = async (key) => (key === 'a.eml' ? Promise.reject(new Error('HTTP 500')) : get(key));

  expect(await importNewsletters({ db, bucket })).toEqual([
    { source: 'scheune-newsletter', outcome: 'failed', error: 'a.eml: HTTP 500' },
    { source: 'scheune-newsletter', outcome: 'stored' },
  ]);
  expect([...store.keys()]).toEqual(['a.eml']);
});

it('deletes the emails of a retired Source without importing them', async () => {
  await loadRegistry(db, registry);
  await db.transaction().execute((tx) => retireSource({ db: tx }, 'scheune-newsletter'));
  const { bucket, store } = fakeBucket({ 'a.eml': email() });

  expect(await importNewsletters({ db, bucket })).toEqual([{ source: 'scheune-newsletter', outcome: 'blocked', error: 'Source retired' }]);
  expect(await fetches()).toEqual([]);
  expect(store.size).toBe(0);
});

it('turns a newsletter into Concerts in a pipeline run, reading its text through the LLM extractor', async () => {
  await loadRegistry(db, registry);
  const { bucket } = fakeBucket({ 'a.eml': email() });
  const model = new MockLanguageModelV4({
    doGenerate: async () => ({
      content: [{ type: 'text', text: JSON.stringify({ listings: [{ title: 'The Testers', date: '2026-12-12', startTime: '20:00', artists: ['The Testers'], isMusic: true }] }) }],
      finishReason: { unified: 'stop', raw: 'stop' },
      usage: { inputTokens: { total: 100, noCache: 100, cacheRead: 0, cacheWrite: 0 }, outputTokens: { total: 20, text: 20, reasoning: 0 } },
      warnings: [],
    }),
  });
  const fetcher: Fetcher = async () => new Response(null, { status: 404 });

  const summary = await runPipeline({ db, fetcher, model, bucket, hostDelayMs: 0 });

  expect(summary.sources.stored).toBe(1);
  const prompt = JSON.stringify(model.doGenerateCalls[0]!.prompt);
  expect(prompt).toContain('Sa 12.12. 20 Uhr: The Testers'); // the email's text, not its MIME source
  expect(prompt).not.toContain('Message-ID');
  expect(await db.selectFrom('concert').select(['title', 'start_at']).execute()).toEqual([{ title: 'The Testers', start_at: new Date('2026-12-12T19:00:00Z') }]);
});
