import { sql } from 'kysely';
import type { PipelineDeps } from './pipeline.ts';

/**
 * Deletes unpinned Fetches older than 90 days (ADR 0005), except a page's newest successful one while it is the
 * Source's own page or lists an upcoming Concert: change detection and Concert matching still need it.
 * Listings cascade; Concerts stay.
 */
export async function deleteExpiredFetches({ db }: Pick<PipelineDeps, 'db'>): Promise<void> {
  // The same Fetch fetchSources reads a page's validators and content hash from.
  const newestPerPage = db
    .selectFrom('fetch')
    .select('id')
    .distinctOn(['source_id', 'url'])
    .where('error', 'is', null)
    .orderBy(['source_id', 'url'])
    .orderBy('fetched_at', 'desc');
  await db
    .deleteFrom('fetch')
    .where('pinned', '=', false)
    .where('fetched_at', '<', sql<Date>`now() - interval '90 days'`)
    // A followed Concert page (issue #31) can stay unchanged for months before its Concert, then expires once it's over.
    .where(({ and, or, eb, exists, not, selectFrom }) =>
      not(
        and([
          eb('id', 'in', newestPerPage),
          or([
            exists(selectFrom('source').whereRef('source.id', '=', 'fetch.source_id').whereRef('source.url', '=', 'fetch.url')),
            exists(selectFrom('listing').whereRef('listing.fetch_id', '=', 'fetch.id').where('listing.local_date', '>=', sql<string>`current_date`)),
          ]),
        ]),
      ),
    )
    .execute();
}

/**
 * Retires a Source after an opt-out or when its extractor is retired: it is no longer fetched and all its
 * Fetches go, pinned ones too (ADR 0005). Listings cascade; Concerts stay, they're Stagepoi's own facts.
 * Run it in a transaction. Disabling a Source for a while is just `active = false`, which keeps its Fetches.
 */
export async function retireSource({ db }: Pick<PipelineDeps, 'db'>, slug: string): Promise<void> {
  const source = await db.updateTable('source').set({ active: false, retired: true }).where('slug', '=', slug).returning('id').executeTakeFirst();
  if (!source) throw new Error(`No Source with slug ${slug}`);
  await db.deleteFrom('fetch').where('source_id', '=', source.id).execute();
}

/** The pinned eval set, for its 6-monthly review: is each pinned Fetch still needed? */
export function pinnedFetches({ db }: Pick<PipelineDeps, 'db'>) {
  return db
    .selectFrom('fetch')
    .innerJoin('source', 'source.id', 'fetch.source_id')
    .select(['fetch.id', 'source.slug as source', 'fetch.url', 'fetch.fetched_at'])
    .where('fetch.pinned', '=', true)
    .orderBy('fetch.fetched_at')
    .execute();
}
