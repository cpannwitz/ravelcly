import { sql, type Kysely } from 'kysely';

// Lifecycle Status and special cases (#8): Open Stage and Lineup TBA flags, and the spot of a Concert at the
// Unlisted Venue. Like every Concert fact, the spot comes from the highest-ranked Listing (source_id, licence_class).
// place_description is a short extracted fact like the title ("Alaunpark, by the playground"), not the Source's
// description text, which stays private TDM material (ADR 0005).
export async function up(db: Kysely<any>): Promise<void> {
  await sql`
    ALTER TABLE listing
      ADD COLUMN place_description text,
      ADD COLUMN latitude double precision,
      ADD COLUMN longitude double precision;
    ALTER TABLE concert
      ADD COLUMN open_stage boolean NOT NULL DEFAULT false,
      ADD COLUMN lineup_tba boolean NOT NULL DEFAULT false,
      ADD COLUMN place_description text,
      ADD COLUMN latitude double precision,
      ADD COLUMN longitude double precision;
  `.execute(db);
}

export async function down(db: Kysely<any>): Promise<void> {
  await sql`
    ALTER TABLE listing DROP COLUMN place_description, DROP COLUMN latitude, DROP COLUMN longitude;
    ALTER TABLE concert DROP COLUMN open_stage, DROP COLUMN lineup_tba, DROP COLUMN place_description, DROP COLUMN latitude, DROP COLUMN longitude;
  `.execute(db);
}
