import { sql, type Kysely } from 'kysely';

// The LLM extractor (#12). An `html_llm` Source is a public page read by an LLM instead of CSS selectors.
// is_music: null until classified; only music Listings become Concerts (VISION: music events, not town events).
export async function up(db: Kysely<any>): Promise<void> {
  await sql`
    ALTER TABLE source
      DROP CONSTRAINT source_format_check,
      ADD CONSTRAINT source_format_check CHECK (format IN ('ical', 'rss', 'json_ld', 'json_api', 'html', 'html_llm', 'newsletter'));
    ALTER TABLE listing ADD COLUMN is_music boolean;
  `.execute(db);
}

export async function down(db: Kysely<any>): Promise<void> {
  await sql`
    ALTER TABLE listing DROP COLUMN is_music;
    ALTER TABLE source
      DROP CONSTRAINT source_format_check,
      ADD CONSTRAINT source_format_check CHECK (format IN ('ical', 'rss', 'json_ld', 'json_api', 'html', 'newsletter'));
  `.execute(db);
}
