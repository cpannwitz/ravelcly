import { sql, type Kysely } from 'kysely';

// Dedupe across Sources (#6).
export async function up(db: Kysely<any>): Promise<void> {
  await sql`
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
  await sql`DROP TABLE concert_pair, ticket_offer`.execute(db);
}
