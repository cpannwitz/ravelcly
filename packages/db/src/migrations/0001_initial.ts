import { sql, type Kysely } from 'kysely';

// IDs are uuids: stable and never reused. Concerts are never deleted (spec #1).
export async function up(db: Kysely<any>): Promise<void> {
  await sql`
    CREATE TABLE city (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      slug text NOT NULL UNIQUE,
      name text NOT NULL,
      country char(2) NOT NULL,
      time_zone text NOT NULL
    );

    CREATE TABLE venue (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      city_id uuid NOT NULL REFERENCES city(id),
      slug text NOT NULL UNIQUE,
      name text NOT NULL,
      address text,
      latitude double precision,
      longitude double precision,
      is_unlisted boolean NOT NULL DEFAULT false,
      review_status text NOT NULL DEFAULT 'accepted'
        CHECK (review_status IN ('accepted', 'needs_review', 'rejected'))
    );
    CREATE UNIQUE INDEX venue_one_unlisted_per_city ON venue (city_id) WHERE is_unlisted;

    CREATE TABLE source (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      venue_id uuid NOT NULL REFERENCES venue(id),
      slug text NOT NULL UNIQUE,
      format text NOT NULL
        CHECK (format IN ('ical', 'rss', 'json_ld', 'json_api', 'html', 'newsletter')),
      url text NOT NULL,
      source_rank text NOT NULL
        CHECK (source_rank IN ('venue', 'ticket_shop', 'city_listing', 'aggregator')),
      language text NOT NULL,
      licence_class text NOT NULL CHECK (licence_class IN ('open', 'non_commercial')),
      active boolean NOT NULL DEFAULT true
    );

    -- Raw response as it arrived: private TDM copy, never committed (ADR 0002, 0005).
    CREATE TABLE "fetch" (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      source_id uuid NOT NULL REFERENCES source(id),
      fetched_at timestamptz NOT NULL DEFAULT now(),
      url text NOT NULL,
      status integer,
      headers jsonb,
      content_type text,
      body text,
      content_hash text,
      error text,
      pinned boolean NOT NULL DEFAULT false,
      extracted_at timestamptz
    );

    CREATE TABLE concert (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      venue_id uuid NOT NULL REFERENCES venue(id),
      local_date date NOT NULL,
      start_at timestamptz NOT NULL,
      end_at timestamptz,
      time_zone text NOT NULL,
      title text NOT NULL,
      source_url text, -- every Concert keeps its source link (docs/legal/venue-websites.md)
      lifecycle_status text NOT NULL DEFAULT 'scheduled'
        CHECK (lifecycle_status IN ('scheduled', 'cancelled', 'postponed', 'moved', 'unconfirmed')),
      review_status text NOT NULL DEFAULT 'needs_review'
        CHECK (review_status IN ('accepted', 'needs_review', 'rejected')),
      review_reasons text[] NOT NULL DEFAULT '{}'
    );

    CREATE TABLE listing (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      fetch_id uuid NOT NULL REFERENCES "fetch"(id) ON DELETE CASCADE,
      extraction_status text NOT NULL CHECK (extraction_status IN ('ok', 'failed')),
      extraction_error text,
      source_key text,
      title text,
      local_date date,
      start_at timestamptz,
      end_at timestamptz,
      source_url text,
      description text, -- Source text: private TDM material, never copied onto a Concert (ADR 0005)
      concert_id uuid REFERENCES concert(id)
    );
  `.execute(db);
}

export async function down(db: Kysely<any>): Promise<void> {
  await sql`DROP TABLE listing, concert, "fetch", source, venue, city`.execute(db);
}
