import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { sql } from 'kysely';
import { MockLanguageModelV4 } from 'ai/test';
import { createDb } from '@stagepoi/db';
import { testDatabaseUrl } from '@stagepoi/db/test-global-setup';
import { loadRegistry, type Registry } from './registry.ts';
import { runPipeline, type Fetcher } from './pipeline.ts';

const db = createDb(testDatabaseUrl);
afterAll(() => db.destroy());
beforeEach(async () => {
  await sql`TRUNCATE listing, concert, "fetch", source, venue, city`.execute(db);
});

const feedUrl = 'https://example-venue.test/shows.ics';

const registry: Registry = {
  cities: [
    {
      slug: 'dresden',
      name: 'Dresden',
      country: 'DE',
      timeZone: 'Europe/Berlin',
      venues: [
        {
          slug: 'example-venue',
          name: 'Example Venue',
          address: 'Beispielstraße 1, 01099 Dresden',
          sources: [
            {
              slug: 'example-venue-ical',
              format: 'ical',
              url: feedUrl,
              sourceRank: 'venue',
              language: 'de',
              licenceClass: 'open',
            },
          ],
        },
      ],
    },
  ],
};

// Synthetic feed: one Concert in local time, one in UTC just after midnight local time.
const ics = `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//test//EN
BEGIN:VEVENT
UID:gig-1@example-venue.test
DTSTAMP:20261101T000000Z
DTSTART;TZID=Europe/Berlin:20261212T200000
DTEND;TZID=Europe/Berlin:20261212T230000
SUMMARY:The Testers
URL:https://example-venue.test/gigs/1
END:VEVENT
BEGIN:VEVENT
UID:gig-2@example-venue.test
DTSTAMP:20261101T000000Z
DTSTART:20261212T233000Z
SUMMARY:Late Night Jam
END:VEVENT
BEGIN:VEVENT
UID:broken@example-venue.test
DTSTAMP:20261101T000000Z
DTSTART:20261213T200000Z
END:VEVENT
END:VCALENDAR
`;

const fakeFetcher: Fetcher = async (url) => {
  expect(url).toBe(feedUrl);
  return new Response(ics, { headers: { 'content-type': 'text/calendar; charset=utf-8' } });
};

const run = (fetcher: Fetcher = fakeFetcher) =>
  runPipeline({ db, fetcher, model: new MockLanguageModelV4() });

const concerts = () =>
  db
    .selectFrom('concert')
    .innerJoin('venue', 'venue.id', 'concert.venue_id')
    .select(['concert.title', 'venue.slug as venue', 'concert.local_date', 'concert.start_at', 'concert.end_at', 'concert.time_zone', 'concert.source_url'])
    .orderBy('concert.start_at')
    .execute();

describe('pipeline run', () => {
  it('loads Dresden with its Unlisted Venue from the registry', async () => {
    await loadRegistry(db, registry);
    await loadRegistry(db, registry); // idempotent

    const venues = await db
      .selectFrom('venue')
      .innerJoin('city', 'city.id', 'venue.city_id')
      .select(['venue.slug', 'venue.is_unlisted', 'city.slug as city', 'city.time_zone'])
      .orderBy('venue.slug')
      .execute();
    expect(venues).toEqual([
      { slug: 'dresden-unlisted', is_unlisted: true, city: 'dresden', time_zone: 'Europe/Berlin' },
      { slug: 'example-venue', is_unlisted: false, city: 'dresden', time_zone: 'Europe/Berlin' },
    ]);
  });

  it('turns an iCal Source into Concerts', async () => {
    await loadRegistry(db, registry);
    await run();

    expect(await concerts()).toEqual([
      {
        title: 'The Testers',
        venue: 'example-venue',
        local_date: '2026-12-12',
        start_at: new Date('2026-12-12T19:00:00Z'),
        end_at: new Date('2026-12-12T22:00:00Z'),
        time_zone: 'Europe/Berlin',
        source_url: 'https://example-venue.test/gigs/1',
      },
      {
        title: 'Late Night Jam',
        venue: 'example-venue',
        local_date: '2026-12-13', // 00:30 in Dresden
        start_at: new Date('2026-12-12T23:30:00Z'),
        end_at: null,
        time_zone: 'Europe/Berlin',
        source_url: null,
      },
    ]);
  });

  it('stores the Fetch as it arrived and marks unparseable events as failed Listings', async () => {
    await loadRegistry(db, registry);
    await run();

    const fetches = await db.selectFrom('fetch').select(['url', 'status', 'content_type', 'body', 'error']).execute();
    expect(fetches).toEqual([
      { url: feedUrl, status: 200, content_type: 'text/calendar; charset=utf-8', body: ics, error: null },
    ]);
    const statuses = await db
      .selectFrom('listing')
      .select(['source_key', 'extraction_status', 'source_url'])
      .orderBy('source_key')
      .execute();
    expect(statuses).toEqual([
      { source_key: 'broken@example-venue.test', extraction_status: 'failed', source_url: null },
      { source_key: 'gig-1@example-venue.test', extraction_status: 'ok', source_url: 'https://example-venue.test/gigs/1' },
      { source_key: 'gig-2@example-venue.test', extraction_status: 'ok', source_url: null },
    ]);
  });

  it('does not duplicate Concerts when the same Source is fetched again', async () => {
    await loadRegistry(db, registry);
    await run();
    await run();

    expect(await concerts()).toHaveLength(2);
  });

  it('records a failed fetch with its error and creates no Concerts', async () => {
    await loadRegistry(db, registry);
    await run(async () => {
      throw new Error('connection refused');
    });

    const fetches = await db.selectFrom('fetch').select(['status', 'body', 'error']).execute();
    expect(fetches).toEqual([{ status: null, body: null, error: 'connection refused' }]);
    expect(await concerts()).toEqual([]);
  });
});
