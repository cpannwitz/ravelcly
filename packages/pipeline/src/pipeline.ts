import { createHash } from 'node:crypto';
import { sql } from 'kysely';
import type { LanguageModel } from 'ai';
import { externalLinkService, localDate, validateListing, type ExtractedListing, type ListingFacts } from '@stagepoi/core';
import type { Db } from '@stagepoi/db';
import { readIcal } from './readers/ical.ts';
import { readJsonApi } from './readers/jsonapi.ts';
import { readJsonLd } from './readers/jsonld.ts';
import { readRss } from './readers/rss.ts';
import { politeClient, decodeBody, responseOptOut } from './polite.ts';

/** URL → response, like global `fetch`. Politeness, robots/TDM checks and conditional requests sit in front of it. */
export type Fetcher = (url: string, init: { headers: Record<string, string>; redirect: 'manual' }) => Promise<Response>;

/** What a reader sees of a Fetch. `timeZone` is the Venue's, for times the Source gives without one. */
export interface FetchInput {
  body: string;
  fetchedAt: Date;
  timeZone: string;
  config?: unknown; // the Source's reader config, e.g. a JSON API's field paths
}

/** A Source reader: a Fetch → candidate Listings (raw ListingFacts). Deterministic readers and the LLM extractor alike. */
export type Reader = (input: FetchInput) => Record<string, unknown>[] | Promise<Record<string, unknown>[]>;

/**
 * The reader contract: Fetch → Listings, each validated and carrying its Extraction Status.
 * A Fetch the reader cannot read at all becomes one failed Listing, so one broken Source can't stop a run.
 */
export async function readListings(reader: Reader, input: FetchInput): Promise<ExtractedListing[]> {
  try {
    return (await reader(input)).map(validateListing);
  } catch (e) {
    return [{ status: 'failed', error: e instanceof Error ? e.message : String(e) }];
  }
}

export interface PipelineDeps {
  db: Db;
  fetcher: Fetcher;
  model?: LanguageModel; // unused until the LLM extractor (#12)
  hostDelayMs?: number; // minimum gap between requests to one host
}

const readers: Partial<Record<string, Reader>> = { ical: readIcal, rss: readRss, json_ld: readJsonLd, json_api: readJsonApi };

export async function runPipeline(deps: PipelineDeps): Promise<FetchOutcome[]> {
  const outcomes = await fetchSources(deps);
  await extractFetches(deps);
  await dedupeListings(deps);
  return outcomes;
}

export interface FetchOutcome {
  source: string; // slug
  outcome: 'stored' | 'unchanged' | 'blocked' | 'failed';
  error?: string;
}

/**
 * Fetches every active Source due today (or only `options.source`, for debugging) politely, and stores new
 * content as it arrived. Failures are stored as Fetches with their error. Returns one outcome per Source fetched.
 */
export async function fetchSources(
  { db, fetcher, hostDelayMs = 5000 }: PipelineDeps,
  options: { source?: string } = {},
): Promise<FetchOutcome[]> {
  const client = politeClient(fetcher, hostDelayMs);
  let query = db
    .selectFrom('source')
    .select(['id', 'slug', 'url'])
    .where('active', '=', true)
    .where('format', '!=', 'newsletter')
    // At most once per calendar day (UTC), so a daily cron that fires a little early or late still fetches.
    .where((eb) =>
      eb.or([
        eb('last_fetched_at', 'is', null),
        eb('last_fetched_at', '<', sql<Date>`date_trunc('day', now() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC'`),
      ]),
    );
  if (options.source) query = query.where('slug', '=', options.source);

  const outcomes: FetchOutcome[] = [];
  for (const source of await query.execute()) {
    // Every attempt counts, whatever its outcome.
    await db.updateTable('source').set({ last_fetched_at: sql<Date>`now()` }).where('id', '=', source.id).execute();
    const base = { source_id: source.id, url: source.url };
    const fail = async (error: string) => {
      outcomes.push({ source: source.slug, outcome: 'failed', error });
      await db.insertInto('fetch').values({ ...base, error }).execute();
    };
    // After an opt-out we may neither keep this Source's Fetches nor fetch it again
    // (docs/legal/tdm-text-and-data-mining.md), so the Source is retired until the founder re-enables it.
    // Listings cascade; Concerts stay, they're Stagepoi's own facts (ADR 0005).
    const block = async (reason: string) => {
      outcomes.push({ source: source.slug, outcome: 'blocked', error: reason });
      await db.transaction().execute(async (tx) => {
        await tx.updateTable('source').set({ active: false }).where('id', '=', source.id).execute();
        await tx.deleteFrom('fetch').where('source_id', '=', source.id).execute();
        await tx.insertInto('fetch').values({ ...base, error: `blocked: ${reason}` }).execute();
      });
    };

    let res: Response, body: string, latest: { headers: unknown; content_hash: string | null } | undefined;
    try {
      // Conditional request against the latest stored Fetch; unchanged content is neither stored nor re-extracted.
      // shortcut: validators and hash come from the latest stored Fetch, so once retention (#15) deletes it, unchanged content is stored again; keep the latest Fetch per Source or move them onto Source then.
      latest = await db
        .selectFrom('fetch')
        .select(['headers', 'content_hash'])
        .where('source_id', '=', source.id)
        .where('error', 'is', null)
        .orderBy('fetched_at', 'desc')
        .executeTakeFirst();
      const validators = (latest?.headers ?? {}) as Record<string, string>;
      const page = await client.page(source.url, {
        ...(validators.etag && { 'if-none-match': validators.etag }),
        ...(validators['last-modified'] && { 'if-modified-since': validators['last-modified'] }),
      });
      if ('reserved' in page) {
        await block(page.reserved);
        continue;
      }
      res = page.res;
      body = await decodeBody(res);
    } catch (e) {
      await fail(e instanceof Error ? e.message : String(e));
      continue;
    }

    const reservedHere = responseOptOut(res, body);
    if (reservedHere) {
      await block(reservedHere);
      continue;
    }
    const contentHash = createHash('sha256').update(body).digest('hex');
    if (res.status === 304 || (res.ok && contentHash === latest?.content_hash)) {
      outcomes.push({ source: source.slug, outcome: 'unchanged' });
      continue;
    }
    // A non-2xx response is stored too: its body helps debugging.
    await db
      .insertInto('fetch')
      .values({
        ...base,
        status: res.status,
        headers: Object.fromEntries(res.headers),
        content_type: res.headers.get('content-type'),
        body,
        content_hash: contentHash,
        error: res.ok ? null : `HTTP ${res.status}`,
      })
      .execute();
    outcomes.push(res.ok ? { source: source.slug, outcome: 'stored' } : { source: source.slug, outcome: 'failed', error: `HTTP ${res.status}` });
  }
  return outcomes;
}

const fetchesToRead = (db: Db) =>
  db
    .selectFrom('fetch')
    .innerJoin('source', 'source.id', 'fetch.source_id')
    .innerJoin('venue', 'venue.id', 'source.venue_id')
    .innerJoin('city', 'city.id', 'venue.city_id')
    .select(['fetch.id', 'fetch.body', 'fetch.fetched_at', 'fetch.source_id', 'source.format', 'source.language', 'source.licence_class', 'source.config', 'city.time_zone'])
    .where('fetch.error', 'is', null);
type FetchToRead = Awaited<ReturnType<ReturnType<typeof fetchesToRead>['execute']>>[number];

/** Turns successful Fetches that haven't been extracted yet into Listings. */
export async function extractFetches({ db }: Pick<PipelineDeps, 'db'>): Promise<void> {
  for (const f of await fetchesToRead(db).where('fetch.extracted_at', 'is', null).execute()) await extractFetch(db, f);
}

/**
 * Re-runs extraction on stored Fetches of one Source and/or those with failed Listings, after a reader or
 * config fix, then dedupes. Each Fetch's Listings are replaced; Concerts are never deleted.
 */
export async function reextractFetches({ db }: Pick<PipelineDeps, 'db'>, options: { source?: string; failed?: boolean }): Promise<void> {
  let query = fetchesToRead(db);
  if (options.source) query = query.where('source.slug', '=', options.source);
  if (options.failed) {
    query = query.where(({ exists, selectFrom }) =>
      exists(selectFrom('listing').whereRef('listing.fetch_id', '=', 'fetch.id').where('listing.extraction_status', '=', 'failed')),
    );
  }
  for (const f of await query.execute()) await extractFetch(db, f);
  await dedupeListings({ db });
}

/** Reads one Fetch into Listings, replacing any it had. A replaced Listing's Concert passes to its successor with the same source key. */
async function extractFetch(db: Db, f: FetchToRead): Promise<void> {
  const reader = readers[f.format];
  if (!reader || f.body === null) return; // no reader for this format yet

  const listings = await readListings(reader, { body: f.body, fetchedAt: f.fetched_at, timeZone: f.time_zone, config: f.config });
  await db.transaction().execute(async (tx) => {
    const replaced = await tx.deleteFrom('listing').where('fetch_id', '=', f.id).returning(['source_key', 'concert_id']).execute();
    // shortcut: a rejoined Listing doesn't refresh its Concert's title or times, and a changed source key leaves its old Concert orphaned; Source Rank resolution (#6) should update Concerts from their Listings.
    const concertOf = new Map(replaced.filter((r) => r.concert_id).map((r) => [r.source_key, r.concert_id!]));

    for (const l of listings) {
      if (l.status === 'failed') {
        await tx.insertInto('listing').values({ fetch_id: f.id, extraction_status: l.status, extraction_error: l.error, source_key: l.sourceKey ?? null }).execute();
        continue;
      }
      const { facts } = l;
      const concertId = concertOf.get(facts.sourceKey) ?? null;
      await tx
        .insertInto('listing')
        .values({
          fetch_id: f.id,
          concert_id: concertId,
          extraction_status: l.status,
          extraction_error: l.status === 'partial' ? l.error : null,
          source_key: facts.sourceKey,
          title: facts.title,
          local_date: facts.localDate ?? localDate(facts.startAt!, f.time_zone), // ListingFacts needs one of them
          start_at: facts.startAt ?? null,
          end_at: facts.endAt ?? null,
          doors_at: facts.doorsAt ?? null,
          source_url: facts.sourceUrl ?? null,
          poster_url: facts.posterUrl ?? null,
          description: facts.description ?? null,
          artists: JSON.stringify(facts.artists),
          ticket_offers: JSON.stringify(facts.ticketOffers),
          source_tags: JSON.stringify(facts.sourceTags.map((t) => ({ ...t, language: f.language }))),
        })
        .execute();
      // A rejoined Listing skips dedupe, so its Artists are linked here; a reader fix may have found new ones.
      if (concertId) await linkArtists(tx, concertId, facts.artists, { source_id: f.source_id, licence_class: f.licence_class });
    }
    await tx.updateTable('fetch').set({ extracted_at: new Date() }).where('id', '=', f.id).execute();
  });
}

/**
 * Naive dedupe: a Listing joins the Concert of an earlier Listing with the same Source and source key,
 * otherwise it creates a new Concert. Cross-Source matching comes in #6.
 */
export async function dedupeListings({ db }: Pick<PipelineDeps, 'db'>): Promise<void> {
  const listings = await db
    .selectFrom('listing')
    .innerJoin('fetch', 'fetch.id', 'listing.fetch_id')
    .innerJoin('source', 'source.id', 'fetch.source_id')
    .innerJoin('venue', 'venue.id', 'source.venue_id')
    .innerJoin('city', 'city.id', 'venue.city_id')
    .select([
      'listing.id',
      'listing.source_key',
      'listing.title',
      'listing.local_date',
      'listing.start_at',
      'listing.end_at',
      'listing.source_url',
      'listing.artists',
      'fetch.source_id',
      'source.venue_id',
      'source.licence_class',
      'city.time_zone',
    ])
    .where('listing.extraction_status', 'in', ['ok', 'partial'])
    .where('listing.concert_id', 'is', null)
    .orderBy('fetch.fetched_at')
    .execute();

  for (const l of listings) {
    await db.transaction().execute(async (tx) => {
      const existing = await tx
        .selectFrom('listing')
        .innerJoin('fetch', 'fetch.id', 'listing.fetch_id')
        .select('listing.concert_id')
        .where('fetch.source_id', '=', l.source_id)
        .where('listing.source_key', '=', l.source_key)
        .where('listing.concert_id', 'is not', null)
        .executeTakeFirst();

      const concertId =
        existing?.concert_id ??
        (
          await tx
            .insertInto('concert')
            .values({
              venue_id: l.venue_id,
              // stored Listings always carry these (ListingFacts)
              title: l.title!,
              local_date: l.local_date!,
              start_at: l.start_at,
              end_at: l.end_at,
              time_zone: l.time_zone,
              source_url: l.source_url,
              // shortcut: every new Concert waits for review; the real Review Status rules come in #6
              review_reasons: ['single Listing'],
            })
            .returning('id')
            .executeTakeFirstOrThrow()
        ).id;

      await tx.updateTable('listing').set({ concert_id: concertId }).where('id', '=', l.id).execute();

      await linkArtists(tx, concertId, l.artists as ListingFacts['artists'], { source_id: l.source_id, licence_class: l.licence_class });
    });
  }
}

/** Links a Concert to its Artists (created on first sight) and their candidate External Links; re-linking is a no-op. */
async function linkArtists(db: Db, concertId: string, artists: ListingFacts['artists'], provenance: { source_id: string; licence_class: string }): Promise<void> {
  // shortcut: an Artist is found only by an exact name variant; Artist matching and merging come later (spec #1).
  for (const { name, links } of artists) {
    const artist =
      (await db.selectFrom('artist').select('id').where(sql<boolean>`${name} = ANY(name_variants)`).executeTakeFirst()) ??
      (await db.insertInto('artist').values({ name, name_variants: [name], ...provenance }).returning('id').executeTakeFirstOrThrow());
    await db.insertInto('concert_artist').values({ concert_id: concertId, artist_id: artist.id, ...provenance }).onConflict((oc) => oc.doNothing()).execute();
    for (const url of links) {
      const { service, externalId } = externalLinkService(url);
      await db
        .insertInto('external_link')
        .values({ artist_id: artist.id, service, external_id: externalId, url, ...provenance })
        .onConflict((oc) => oc.doNothing())
        .execute();
    }
  }
}
