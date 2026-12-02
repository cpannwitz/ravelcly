import type { Db } from '@stagepoi/db';

interface RegistrySource {
  slug: string;
  format: 'ical' | 'rss' | 'json_ld' | 'json_api' | 'html' | 'html_llm' | 'newsletter';
  url: string;
  sourceRank: 'venue' | 'ticket_shop' | 'city_listing' | 'aggregator';
  language: string;
  licenceClass: 'open' | 'non_commercial';
  config?: Record<string, unknown>; // reader config, e.g. a JSON API's field paths; `follow`: a CSS selector for links to per-Concert pages
}

export interface Registry {
  cities: {
    slug: string;
    name: string;
    country: string;
    timeZone: string;
    venues: {
      slug: string;
      name: string;
      address?: string;
      latitude?: number;
      longitude?: number;
      sources: RegistrySource[];
    }[];
    unlistedSources?: RegistrySource[]; // Sources of one-off spots, attached to the City's Unlisted Venue
  }[];
}

/** Upserts the registry by slug, so re-loading keeps every ID stable. Also ensures each City's Unlisted Venue. */
export async function loadRegistry(db: Db, registry: Registry): Promise<void> {
  await db.transaction().execute(async (tx) => {
    for (const city of registry.cities) {
      const { id: cityId } = await tx
        .insertInto('city')
        .values({ slug: city.slug, name: city.name, country: city.country, time_zone: city.timeZone })
        .onConflict((oc) =>
          oc.column('slug').doUpdateSet({ name: city.name, country: city.country, time_zone: city.timeZone }),
        )
        .returning('id')
        .executeTakeFirstOrThrow();

      const unlisted = { slug: `${city.slug}-unlisted`, name: `${city.name} (Unlisted Venue)`, isUnlisted: true, sources: city.unlistedSources ?? [] };
      for (const venue of [unlisted, ...city.venues]) {
        const values = {
          city_id: cityId,
          name: venue.name,
          address: 'address' in venue ? (venue.address ?? null) : null,
          latitude: 'latitude' in venue ? (venue.latitude ?? null) : null,
          longitude: 'longitude' in venue ? (venue.longitude ?? null) : null,
        };
        const { id: venueId } = await tx
          .insertInto('venue')
          .values({ ...values, slug: venue.slug, is_unlisted: 'isUnlisted' in venue })
          .onConflict((oc) => oc.column('slug').doUpdateSet(values))
          .returning('id')
          .executeTakeFirstOrThrow();

        for (const source of venue.sources) {
          const values = {
            venue_id: venueId,
            format: source.format,
            url: source.url,
            source_rank: source.sourceRank,
            language: source.language,
            licence_class: source.licenceClass,
            config: source.config ? JSON.stringify(source.config) : null,
          };
          await tx
            .insertInto('source')
            .values({ ...values, slug: source.slug })
            .onConflict((oc) => oc.column('slug').doUpdateSet(values))
            .execute();
        }
      }
    }
  });
}
