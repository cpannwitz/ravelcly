import { sql, type Kysely } from 'kysely';

// Dedupe across Sources (#6).
export async function up(db: Kysely<any>): Promise<void> {
  await sql`
    -- The Source of a Concert's facts: its highest-ranked Listing's (ADR 0005). Until now each Concert had one Source.
    -- Null only for a Concert whose Listings were all deleted before this migration.
    ALTER TABLE concert
      ADD COLUMN source_id uuid REFERENCES source(id),
      ADD COLUMN licence_class text CHECK (licence_class IN ('open', 'non_commercial'));
    UPDATE concert SET source_id = f.source_id, licence_class = s.licence_class
      FROM listing l JOIN "fetch" f ON f.id = l.fetch_id JOIN source s ON s.id = f.source_id
      WHERE l.concert_id = concert.id;

    -- A Concert's Ticket Offers from all its Listings. Like the Concert, they outlive the Listings (ADR 0005).
    -- source_id and licence_class: the highest-ranked Source that listed the offer.
    CREATE TABLE ticket_offer (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      concert_id uuid NOT NULL REFERENCES concert(id),
      seller text,
      url text NOT NULL,
      price numeric, -- in major units, e.g. 15.5
      currency char(3),
      availability text CHECK (availability IN ('available', 'sold_out', 'at_door_only')),
      source_id uuid NOT NULL REFERENCES source(id),
      licence_class text NOT NULL CHECK (licence_class IN ('open', 'non_commercial')),
      UNIQUE (concert_id, url)
    );

    -- Concerts the identity rule couldn't tell apart: maybe the same Concert, left for the LLM judge (#13).
    -- Both need review until it decides.
    CREATE TABLE concert_pair (
      concert_id uuid NOT NULL REFERENCES concert(id),
      other_concert_id uuid NOT NULL REFERENCES concert(id),
      PRIMARY KEY (concert_id, other_concert_id)
    );
  `.execute(db);
}

export async function down(db: Kysely<any>): Promise<void> {
  await sql`
    DROP TABLE concert_pair, ticket_offer;
    ALTER TABLE concert DROP COLUMN source_id, DROP COLUMN licence_class;
  `.execute(db);
}
