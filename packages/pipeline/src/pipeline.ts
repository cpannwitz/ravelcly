import { createHash } from 'node:crypto';
import { z } from 'zod';
import type { LanguageModel } from 'ai';
import { ListingFacts, localDate } from '@stagepoi/core';
import type { Db } from '@stagepoi/db';
import { readIcal } from './readers/ical.ts';

/** URL → response. Politeness, robots/TDM checks and conditional requests sit in front of it (#3). */
export type Fetcher = (url: string) => Promise<Response>;

/** The reader contract: a Fetch body → candidate Listings, validated against ListingFacts before storing. */
export type Reader = (body: string) => Record<string, unknown>[];

export interface PipelineDeps {
  db: Db;
  fetcher: Fetcher;
  model?: LanguageModel; // unused until the LLM extractor (#12)
}

const readers: Partial<Record<string, Reader>> = { ical: readIcal };

export async function runPipeline(deps: PipelineDeps): Promise<void> {
  await fetchSources(deps);
  await extractFetches(deps);
  await dedupeListings(deps);
}

/** Fetches every active Source once and stores the response as it arrived, or the error. */
export async function fetchSources({ db, fetcher }: PipelineDeps): Promise<void> {
  const sources = await db
    .selectFrom('source')
    .select(['id', 'url'])
    .where('active', '=', true)
    .where('format', '!=', 'newsletter')
    .execute();

  for (const source of sources) {
    const base = { source_id: source.id, url: source.url };
    try {
      const res = await fetcher(source.url);
      const body = await res.text();
      await db
        .insertInto('fetch')
        .values({
          ...base,
          status: res.status,
          headers: Object.fromEntries(res.headers),
          content_type: res.headers.get('content-type'),
          body,
          content_hash: createHash('sha256').update(body).digest('hex'),
          error: res.ok ? null : `HTTP ${res.status}`,
        })
        .execute();
    } catch (e) {
      await db
        .insertInto('fetch')
        .values({ ...base, error: e instanceof Error ? e.message : String(e) })
        .execute();
    }
  }
}

/** Turns successful Fetches that haven't been extracted yet into Listings. */
export async function extractFetches({ db }: Pick<PipelineDeps, 'db'>): Promise<void> {
  const fetches = await db
    .selectFrom('fetch')
    .innerJoin('source', 'source.id', 'fetch.source_id')
    .innerJoin('venue', 'venue.id', 'source.venue_id')
    .innerJoin('city', 'city.id', 'venue.city_id')
    .select(['fetch.id', 'fetch.body', 'source.format', 'city.time_zone'])
    .where('fetch.extracted_at', 'is', null)
    .where('fetch.error', 'is', null)
    .execute();

  for (const f of fetches) {
    const reader = readers[f.format];
    if (!reader || f.body === null) continue; // no reader for this format yet

    const rows = reader(f.body).map((raw) => {
      const parsed = ListingFacts.safeParse(raw);
      if (!parsed.success) {
        return {
          fetch_id: f.id,
          extraction_status: 'failed',
          extraction_error: z.prettifyError(parsed.error),
          source_key: typeof raw.sourceKey === 'string' ? raw.sourceKey : null,
        };
      }
      const l = parsed.data;
      return {
        fetch_id: f.id,
        extraction_status: 'ok',
        source_key: l.sourceKey,
        title: l.title,
        local_date: localDate(l.startAt, f.time_zone),
        start_at: l.startAt,
        end_at: l.endAt ?? null,
        source_url: l.sourceUrl ?? null,
        description: l.description ?? null,
      };
    });

    await db.transaction().execute(async (tx) => {
      if (rows.length) await tx.insertInto('listing').values(rows).execute();
      await tx.updateTable('fetch').set({ extracted_at: new Date() }).where('id', '=', f.id).execute();
    });
  }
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
      'fetch.source_id',
      'source.venue_id',
      'city.time_zone',
    ])
    .where('listing.extraction_status', '=', 'ok')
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
              // ok Listings always carry these (ListingFacts)
              title: l.title!,
              local_date: l.local_date!,
              start_at: l.start_at!,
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
    });
  }
}
