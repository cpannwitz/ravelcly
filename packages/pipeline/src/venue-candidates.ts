import { sql } from 'kysely';
import { sourceRanks } from '@stagepoi/core';
import type { Db } from '@stagepoi/db';

/**
 * Records the spots that Sources of an Unlisted Venue report as Venue Candidates, and accepts one once several Sources
 * report it and it has coordinates, so vague text like "Innenstadt" waits for the founder. Each accepted candidate,
 * by that rule or by the founder, becomes a Venue, and every Concert at its spot moves from the Unlisted Venue there.
 * Rejecting a candidate that is already a Venue undoes nothing: move its Concerts back by hand. Returns the moved Concerts.
 */
export async function promoteVenueCandidates(db: Db): Promise<string[]> {
  return db.transaction().execute(async (tx) => {
    const spots = sql`
      SELECT v.city_id, place_key(l.place_description) AS place_key, l.place_description, l.latitude, l.longitude,
        s.id AS source_id, s.licence_class, s.source_rank, f.fetched_at
      FROM listing l JOIN "fetch" f ON f.id = l.fetch_id JOIN source s ON s.id = f.source_id JOIN venue v ON v.id = s.venue_id
      WHERE v.is_unlisted AND l.place_description IS NOT NULL`;
    await sql`
      INSERT INTO venue_candidate (city_id, place_key, name, latitude, longitude, source_id, licence_class)
      SELECT DISTINCT ON (city_id, place_key) city_id, place_key, place_description, latitude, longitude, source_id, licence_class
      FROM (${spots}) spot
      -- shortcut: a candidate's facts are set once; later coordinates from other Sources don't fill them in, the founder can.
      ORDER BY city_id, place_key, latitude IS NULL, array_position(${sourceRanks}::text[], source_rank), fetched_at
      ON CONFLICT (city_id, place_key) DO NOTHING`.execute(tx);
    await sql`
      INSERT INTO venue_candidate_source (candidate_id, source_id)
      SELECT DISTINCT vc.id, spot.source_id FROM (${spots}) spot JOIN venue_candidate vc USING (city_id, place_key)
      ON CONFLICT DO NOTHING`.execute(tx);
    await sql`
      UPDATE venue_candidate vc SET auto_review_status = 'accepted'
      WHERE vc.latitude IS NOT NULL AND (SELECT count(*) FROM venue_candidate_source cs WHERE cs.candidate_id = vc.id) >= 2`.execute(tx);

    const accepted = await tx.selectFrom('venue_candidate').selectAll().where('review_status', '=', 'accepted').where('venue_id', 'is', null).execute();
    for (const c of accepted) {
      // A spot named like a Venue already in the City is that Venue.
      const known = await tx
        .selectFrom('venue')
        .select('id')
        .where('city_id', '=', c.city_id)
        .where('is_unlisted', '=', false)
        .where(sql<boolean>`place_key(name) = place_key(${c.name})`)
        .executeTakeFirst();
      let slug = c.name.toLowerCase().replaceAll('ß', 'ss').normalize('NFKD').replace(/\p{M}/gu, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      if (await tx.selectFrom('venue').select('id').where('slug', '=', slug).executeTakeFirst()) slug += `-${c.id.slice(0, 8)}`;
      const venueId =
        known?.id ??
        (
          await tx
            .insertInto('venue')
            .values({ city_id: c.city_id, slug, name: c.name, latitude: c.latitude, longitude: c.longitude, source_id: c.source_id, licence_class: c.licence_class })
            .returning('id')
            .executeTakeFirstOrThrow()
        ).id;
      await tx.updateTable('venue_candidate').set({ venue_id: venueId }).where('id', '=', c.id).execute();
    }

    const moved = await sql<{ id: string }>`
      UPDATE concert c SET venue_id = vc.venue_id
      FROM venue u, venue_candidate vc
      WHERE u.id = c.venue_id AND u.is_unlisted AND vc.city_id = u.city_id AND vc.venue_id IS NOT NULL
        AND vc.place_key = place_key(c.place_description)
      RETURNING c.id`.execute(tx);
    return moved.rows.map((r) => r.id);
  });
}
