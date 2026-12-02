import { sql, type Kysely } from 'kysely';

// A Listing whose Source text looks like it holds a time the reader couldn't read (#47), so the run summary shows drifting wording.
export async function up(db: Kysely<any>): Promise<void> {
  await sql`ALTER TABLE listing ADD COLUMN unparsed_time_text boolean NOT NULL DEFAULT false`.execute(db);
}

export async function down(db: Kysely<any>): Promise<void> {
  await sql`ALTER TABLE listing DROP COLUMN unparsed_time_text`.execute(db);
}
