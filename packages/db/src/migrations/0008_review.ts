import { sql, type Kysely } from 'kysely';

// Review workflow (#7), done in a database UI. The founder decides by setting review_decision on a concert or
// venue_candidate row; the pipeline only ever writes auto_review_status, so re-runs never overwrite a decision.
// review_status is what everything else reads. The review_* views list what needs a look.
export async function up(db: Kysely<any>): Promise<void> {
  await sql`
    ALTER TABLE concert RENAME COLUMN review_status TO auto_review_status;
    ALTER TABLE concert
      ADD COLUMN review_decision text CHECK (review_decision IN ('accepted', 'needs_review', 'rejected')),
      ADD COLUMN review_status text GENERATED ALWAYS AS (coalesce(review_decision, auto_review_status)) STORED NOT NULL;

    -- How a spot is recognised again: its place description, ignoring case and spacing.
    -- shortcut: exact text only, so "Alaunpark" and "Alaunpark, by the playground" are two spots; compare coordinates if that splits real spots.
    CREATE FUNCTION place_key(text) RETURNS text IMMUTABLE STRICT LANGUAGE sql
      RETURN lower(regexp_replace(btrim($1), '\\s+', ' ', 'g'));

    -- A Venue added from a Venue Candidate has its name and coordinates from a Source (ADR 0005). Null for the registry's own.
    ALTER TABLE venue
      ADD COLUMN source_id uuid REFERENCES source(id),
      ADD COLUMN licence_class text CHECK (licence_class IN ('open', 'non_commercial'));

    -- A spot that Sources of the Unlisted Venue report. Name and coordinates come from the highest-ranked Source that
    -- reported it first (source_id, licence_class); the founder may rename it before accepting. Accepted, it becomes a
    -- Venue (venue_id) and its Concerts move there on the next dedupe or run.
    -- shortcut: such a Venue lives only in the database, not registry/venues.json; add it there by hand to keep it on a rebuild.
    CREATE TABLE venue_candidate (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      city_id uuid NOT NULL REFERENCES city(id),
      place_key text NOT NULL,
      name text NOT NULL,
      latitude double precision,
      longitude double precision,
      source_id uuid NOT NULL REFERENCES source(id),
      licence_class text NOT NULL CHECK (licence_class IN ('open', 'non_commercial')),
      auto_review_status text NOT NULL DEFAULT 'needs_review' CHECK (auto_review_status IN ('accepted', 'needs_review', 'rejected')),
      review_decision text CHECK (review_decision IN ('accepted', 'needs_review', 'rejected')),
      review_status text GENERATED ALWAYS AS (coalesce(review_decision, auto_review_status)) STORED NOT NULL,
      venue_id uuid REFERENCES venue(id),
      UNIQUE (city_id, place_key)
    );
    -- Every Source that reported the spot: several of them accept it automatically.
    CREATE TABLE venue_candidate_source (
      candidate_id uuid NOT NULL REFERENCES venue_candidate(id),
      source_id uuid NOT NULL REFERENCES source(id),
      PRIMARY KEY (candidate_id, source_id)
    );

    -- Concerts needing review, soonest first, with why and each Source's latest Listing of them.
    CREATE VIEW review_concerts AS
      SELECT c.id, c.local_date, c.start_at, c.title, v.name AS venue, c.place_description, c.lifecycle_status,
        c.review_reasons, c.review_decision,
        (SELECT jsonb_agg(to_jsonb(l) ORDER BY l.fetched_at DESC) FROM (
          SELECT DISTINCT ON (f.source_id) s.slug AS source, s.source_rank, f.fetched_at, l.extraction_status,
            l.extraction_error, l.title, l.local_date, l.start_at, l.source_url, l.place_description
          FROM listing l JOIN "fetch" f ON f.id = l.fetch_id JOIN source s ON s.id = f.source_id
          WHERE l.concert_id = c.id
          ORDER BY f.source_id, f.fetched_at DESC
        ) l) AS listings
      FROM concert c JOIN venue v ON v.id = c.venue_id
      WHERE c.review_status = 'needs_review'
      ORDER BY c.local_date, c.start_at;

    -- Venue Candidates, undecided ones first, with the Sources and Concerts behind them. Decide on venue_candidate.
    CREATE VIEW review_venue_candidates AS
      SELECT vc.id, ci.name AS city, vc.name, vc.latitude, vc.longitude, vc.review_status, vc.review_decision,
        array(SELECT s.slug FROM venue_candidate_source cs JOIN source s ON s.id = cs.source_id
              WHERE cs.candidate_id = vc.id ORDER BY s.slug) AS sources,
        (SELECT count(*)::int FROM concert c JOIN venue u ON u.id = c.venue_id
         WHERE u.city_id = vc.city_id AND place_key(c.place_description) = vc.place_key) AS concerts,
        v.slug AS venue
      FROM venue_candidate vc JOIN city ci ON ci.id = vc.city_id LEFT JOIN venue v ON v.id = vc.venue_id
      ORDER BY vc.review_status <> 'needs_review', ci.name, vc.name;
  `.execute(db);
}

export async function down(db: Kysely<any>): Promise<void> {
  await sql`
    DROP VIEW review_venue_candidates, review_concerts;
    DROP TABLE venue_candidate_source, venue_candidate;
    ALTER TABLE venue DROP COLUMN source_id, DROP COLUMN licence_class;
    DROP FUNCTION place_key(text);
    ALTER TABLE concert DROP COLUMN review_status, DROP COLUMN review_decision;
    ALTER TABLE concert RENAME COLUMN auto_review_status TO review_status;
  `.execute(db);
}
