import { sql, type Kysely } from 'kysely';

// When a Source was last requested (any outcome), for the once-a-day limit. ETag, Last-Modified and the
// content hash come from the Source's latest stored Fetch.
export async function up(db: Kysely<any>): Promise<void> {
  await sql`ALTER TABLE source ADD COLUMN last_fetched_at timestamptz`.execute(db);
}

export async function down(db: Kysely<any>): Promise<void> {
  await sql`ALTER TABLE source DROP COLUMN last_fetched_at`.execute(db);
}
