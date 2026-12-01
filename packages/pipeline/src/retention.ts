import { sql } from 'kysely';
import type { PipelineDeps } from './pipeline.ts';

/**
 * Deletes unpinned Fetches older than 90 days (ADR 0005), except each Source's newest successful one:
 * change detection and Concert matching still need it. Listings cascade; Concerts stay.
 */
export async function deleteExpiredFetches({ db }: Pick<PipelineDeps, 'db'>): Promise<void> {
  await db
    .deleteFrom('fetch')
    .where('pinned', '=', false)
    .where('fetched_at', '<', sql<Date>`now() - interval '90 days'`)
    // The same Fetch fetchSources reads its validators and content hash from.
    .where('id', 'not in', db.selectFrom('fetch').select('id').distinctOn('source_id').where('error', 'is', null).orderBy('source_id').orderBy('fetched_at', 'desc'))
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
