import { sql, type Kysely } from 'kysely';

// A Source's reader config (#5), e.g. where a JSON API puts each fact. Validated by the reader that reads it.
export async function up(db: Kysely<any>): Promise<void> {
  await sql`ALTER TABLE source ADD COLUMN config jsonb`.execute(db);
}

export async function down(db: Kysely<any>): Promise<void> {
  await sql`ALTER TABLE source DROP COLUMN config`.execute(db);
}
