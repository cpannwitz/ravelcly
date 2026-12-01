import { sql, type Kysely } from 'kysely';

// A retired Source (opted out, or its extractor retired) has no Fetches and is never fetched (ADR 0005).
// `active = false` alone is a temporary disable that keeps them. Un-retiring needs both flags flipped.
export async function up(db: Kysely<any>): Promise<void> {
  await sql`
    ALTER TABLE source
      ADD COLUMN retired boolean NOT NULL DEFAULT false,
      ADD CONSTRAINT source_retired_inactive CHECK (NOT (retired AND active))
  `.execute(db);
}

export async function down(db: Kysely<any>): Promise<void> {
  await sql`ALTER TABLE source DROP COLUMN retired`.execute(db);
}
