import { sql, type Kysely } from 'kysely';

// Rich Listing facts (#4). Lists stay jsonb on the Listing: they are one Fetch's working copy, validated by
// ListingFacts in @stagepoi/core. A Listing's Source and licence class come through its Fetch.
export async function up(db: Kysely<any>): Promise<void> {
  await sql`
    ALTER TABLE listing
      ADD COLUMN doors_at timestamptz,
      ADD COLUMN poster_url text, -- linked, never downloaded
      ADD COLUMN artists jsonb NOT NULL DEFAULT '[]',       -- [{ name, links: [url] }], links are raw candidate External Links
      ADD COLUMN ticket_offers jsonb NOT NULL DEFAULT '[]', -- [{ seller, url, price, currency, availability }]
      ADD COLUMN source_tags jsonb NOT NULL DEFAULT '[]',   -- [{ value, field, kind, language }], raw as the Source gives them
      DROP CONSTRAINT listing_extraction_status_check,
      ADD CONSTRAINT listing_extraction_status_check CHECK (extraction_status IN ('ok', 'partial', 'failed'));

    -- An all-day Listing knows only its local date.
    ALTER TABLE concert ALTER COLUMN start_at DROP NOT NULL;

    -- Never deleted. Each new name is a new Artist for now; merging duplicates comes later.
    -- source_id and licence_class: where the Artist was first reported (ADR 0005).
    CREATE TABLE artist (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      name text NOT NULL,
      name_variants text[] NOT NULL,
      source_id uuid NOT NULL REFERENCES source(id),
      licence_class text NOT NULL CHECK (licence_class IN ('open', 'non_commercial'))
    );
    CREATE INDEX artist_name_variants ON artist USING gin (name_variants);

    -- source_id and licence_class: the first Source that put the Artist on this Concert (ADR 0005).
    CREATE TABLE concert_artist (
      concert_id uuid NOT NULL REFERENCES concert(id),
      artist_id uuid NOT NULL REFERENCES artist(id),
      source_id uuid NOT NULL REFERENCES source(id),
      licence_class text NOT NULL CHECK (licence_class IN ('open', 'non_commercial')),
      PRIMARY KEY (concert_id, artist_id)
    );

    -- None required. An Artist's identity prefers service 'musicbrainz' (MBID), then 'wikidata'.
    CREATE TABLE external_link (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      artist_id uuid NOT NULL REFERENCES artist(id),
      service text NOT NULL, -- 'musicbrainz', 'wikidata', else the raw host, e.g. 'thetesters.bandcamp.com'
      external_id text,      -- MBID or Q-ID where the URL carries one
      url text NOT NULL,
      status text NOT NULL DEFAULT 'candidate' CHECK (status IN ('candidate', 'confirmed')),
      source_id uuid NOT NULL REFERENCES source(id),
      licence_class text NOT NULL CHECK (licence_class IN ('open', 'non_commercial')),
      UNIQUE (artist_id, url)
    );
  `.execute(db);
}

export async function down(db: Kysely<any>): Promise<void> {
  await sql`
    DROP TABLE external_link, concert_artist, artist;
    ALTER TABLE concert ALTER COLUMN start_at SET NOT NULL;
    ALTER TABLE listing
      DROP CONSTRAINT listing_extraction_status_check,
      ADD CONSTRAINT listing_extraction_status_check CHECK (extraction_status IN ('ok', 'failed')),
      DROP COLUMN source_tags, DROP COLUMN ticket_offers, DROP COLUMN artists, DROP COLUMN poster_url, DROP COLUMN doors_at;
  `.execute(db);
}
