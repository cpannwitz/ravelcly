import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { sql } from 'kysely';
import { MockLanguageModelV4 } from 'ai/test';
import { createDb } from '@stagepoi/db';
import { testDatabaseUrl } from '@stagepoi/db/test-global-setup';
import { loadRegistry, type Registry } from './registry.ts';
import { dedupeListings, fetchSources, reextractFetches, runPipeline, type Fetcher } from './pipeline.ts';
import { pinnedFetches, retireSource } from './retention.ts';
import type { ConcertToJudge, Judgement } from './llm.ts';

const db = createDb(testDatabaseUrl);
afterAll(() => db.destroy());
beforeEach(async () => {
  await sql`TRUNCATE venue_candidate_source, venue_candidate, ticket_offer, concert_pair, external_link, concert_artist, artist, listing, concert, "fetch", source, venue, city`.execute(db);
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
IMAGE;VALUE=URI:https://example-venue.test/posters/1.jpg
CATEGORIES:Punk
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

type Route = (init: RequestInit) => Response;
const icsRoute: Route = () => new Response(ics, { headers: { 'content-type': 'text/calendar; charset=utf-8' } });

/** A fake Fetcher serving fixed routes (404 otherwise) and recording every request. */
function serve(routes: Record<string, Route> = { [feedUrl]: icsRoute }) {
  const requests: { url: string; headers: Record<string, string>; at: number }[] = [];
  const fetcher: Fetcher = async (url, init) => {
    requests.push({ url, headers: { ...(init.headers as Record<string, string>) }, at: Date.now() });
    return routes[url]?.(init) ?? new Response('not found', { status: 404 });
  };
  return { fetcher, requests, feedRequests: () => requests.filter((r) => r.url === feedUrl) };
}

const run = (fetcher: Fetcher = serve().fetcher) =>
  runPipeline({ db, fetcher, model: llm(), hostDelayMs: 0 });

const aDayPasses = () =>
  db.updateTable('source').set({ last_fetched_at: sql<Date>`last_fetched_at - interval '1 day'` }).execute();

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

  it('turns RSS, JSON-LD and JSON API Sources into Concerts with no Venue-specific code', async () => {
    const venue = (slug: string, format: 'rss' | 'json_ld' | 'json_api', config?: Record<string, unknown>) => ({
      slug,
      name: slug,
      sources: [{ slug: `${slug}-${format}`, format, url: `https://${slug}.test/feed`, sourceRank: 'venue' as const, language: 'de', licenceClass: 'open' as const, config }],
    });
    await loadRegistry(db, {
      cities: [
        {
          ...registry.cities[0]!,
          venues: [
            venue('rss-venue', 'rss'),
            venue('jsonld-venue', 'json_ld'),
            venue('api-venue', 'json_api', { items: 'data', fields: { sourceKey: 'id', title: 'name', startAt: 'begins' } }),
          ],
        },
      ],
    });
    const rss = `<?xml version="1.0"?><rss version="2.0"><channel><title>p</title><link>https://rss-venue.test/</link><description>p</description>
      <item><title>RSS Gig</title><guid>r1</guid><pubDate>Sat, 12 Dec 2026 20:00:00 +0100</pubDate></item></channel></rss>`;
    const html = `<script type="application/ld+json">{"@type":"MusicEvent","url":"https://jsonld-venue.test/1","name":"JSON-LD Gig","startDate":"2026-12-13T20:00"}</script>`;
    const api = JSON.stringify({ data: [{ id: 7, name: 'API Gig', begins: '2026-12-14 20:00' }] });
    const route = (body: string) => () => new Response(body);
    await run(
      serve({ 'https://rss-venue.test/feed': route(rss), 'https://jsonld-venue.test/feed': route(html), 'https://api-venue.test/feed': route(api) })
        .fetcher,
    );

    expect((await concerts()).map(({ title, venue, start_at }) => ({ title, venue, start_at }))).toEqual([
      { title: 'RSS Gig', venue: 'rss-venue', start_at: new Date('2026-12-12T19:00:00Z') },
      { title: 'JSON-LD Gig', venue: 'jsonld-venue', start_at: new Date('2026-12-13T19:00:00Z') },
      { title: 'API Gig', venue: 'api-venue', start_at: new Date('2026-12-14T19:00:00Z') },
    ]);
  });

  it('stores a Fetch decoded by its charset: BOM, content-type header, XML declaration or HTML meta', async () => {
    const venue = (slug: string, format: 'rss' | 'json_ld') => ({
      slug,
      name: slug,
      sources: [{ slug, format, url: `https://${slug}.test/feed`, sourceRank: 'venue' as const, language: 'de', licenceClass: 'open' as const }],
    });
    await loadRegistry(db, { cities: [{ ...registry.cities[0]!, venues: [venue('bom', 'rss'), venue('header', 'rss'), venue('xmldecl', 'rss'), venue('meta', 'json_ld')] }] });
    const rss = (decl: string, title: string) => `<?xml version="1.0"${decl}?><rss version="2.0"><channel><title>p</title><link>https://x.test/</link><description>p</description>
      <item><title>${title}</title><guid>r1</guid><pubDate>Sat, 12 Dec 2026 20:00:00 +0100</pubDate></item></channel></rss>`;
    const html = `<html><head><meta http-equiv="Content-Type" content="text/html; charset=iso-8859-1"></head><body>
      <script type="application/ld+json">{"@type":"MusicEvent","url":"https://meta.test/1","name":"Meta im Täubchenthal","startDate":"2026-12-13T20:00"}</script></body></html>`;
    const latin1 = (body: string, contentType: string) => () => new Response(Buffer.from(body, 'latin1'), { headers: { 'content-type': contentType } });
    await run(
      serve({
        // A misconfigured server's charset loses to the BOM
        'https://bom.test/feed': () => new Response('\uFEFF' + rss('', 'BOM im Täubchenthal'), { headers: { 'content-type': 'application/rss+xml; charset=iso-8859-1' } }),
        'https://header.test/feed': latin1(rss('', 'Header im Täubchenthal'), 'application/rss+xml; charset=ISO-8859-1'),
        'https://xmldecl.test/feed': latin1(rss(' encoding="ISO-8859-1"', 'Deklaration im Täubchenthal'), 'application/xml'),
        'https://meta.test/feed': latin1(html, 'text/html'),
      }).fetcher,
    );

    expect((await concerts()).map((c) => c.title).sort()).toEqual(['BOM im Täubchenthal', 'Deklaration im Täubchenthal', 'Header im Täubchenthal', 'Meta im Täubchenthal']);
  });

  it('falls back to UTF-8 for an unknown charset', async () => {
    await loadRegistry(db, registry);
    await run(serve({ [feedUrl]: () => new Response(ics, { headers: { 'content-type': 'text/calendar; charset=x-bogus' } }) }).fetcher);
    expect(await db.selectFrom('fetch').select(['body', 'error']).execute()).toEqual([{ body: ics, error: null }]);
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

  it('stores Listing facts and raw Source Tags with their provenance', async () => {
    await loadRegistry(db, registry);
    await run();

    const listing = await db
      .selectFrom('listing')
      .innerJoin('fetch', 'fetch.id', 'listing.fetch_id')
      .innerJoin('source', 'source.id', 'fetch.source_id')
      .select(['source.slug as source', 'source.licence_class', 'listing.poster_url', 'listing.artists', 'listing.ticket_offers', 'listing.source_tags'])
      .where('listing.source_key', '=', 'gig-1@example-venue.test')
      .executeTakeFirstOrThrow();
    expect(listing).toEqual({
      source: 'example-venue-ical',
      licence_class: 'open',
      poster_url: 'https://example-venue.test/posters/1.jpg',
      artists: [],
      ticket_offers: [],
      source_tags: [{ value: 'Punk', field: 'CATEGORIES', kind: 'category', language: 'de' }],
    });
  });

  it('creates an Artist per new name, linked to its Concerts with candidate External Links', async () => {
    await loadRegistry(db, registry);
    const source = await db.selectFrom('source').select('id').executeTakeFirstOrThrow();
    const f = await db.insertInto('fetch').values({ source_id: source.id, url: feedUrl, status: 200, body: '' }).returning('id').executeTakeFirstOrThrow();
    const mbid = 'f1b3a1e6-5c3a-4b5e-9d1a-2a3b4c5d6e7f';
    const listing = (key: string, date: string, status: string, artists: unknown[]) => ({
      fetch_id: f.id,
      extraction_status: status,
      source_key: key,
      title: key,
      local_date: date,
      start_at: new Date(`${date}T19:00:00Z`),
      artists: JSON.stringify(artists),
      is_music: true,
    });
    await db
      .insertInto('listing')
      .values([
        listing('night-1', '2026-12-12', 'ok', [
          { name: 'The Testers', links: [`https://musicbrainz.org/artist/${mbid}`, 'https://www.wikidata.org/wiki/Q42', 'https://thetesters.bandcamp.com/'] },
        ]),
        listing('night-2', '2026-12-13', 'partial', [
          { name: 'The Testers', links: ['https://thetesters.bandcamp.com/'] },
          { name: 'Testers', links: [] }, // a name variant is a new Artist until Artists are merged
        ]),
      ])
      .execute();

    await dedupeListings({ db });

    const lineups = await db
      .selectFrom('concert')
      .innerJoin('concert_artist', 'concert_artist.concert_id', 'concert.id')
      .innerJoin('artist', 'artist.id', 'concert_artist.artist_id')
      .innerJoin('source', 'source.id', 'concert_artist.source_id')
      .select(['concert.title', 'artist.name', 'artist.name_variants', 'artist.licence_class', 'source.slug as source', 'concert_artist.licence_class as link_licence'])
      .orderBy(['concert.title', 'artist.name'])
      .execute();
    expect(lineups).toEqual([
      { title: 'night-1', name: 'The Testers', name_variants: ['The Testers'], licence_class: 'open', source: 'example-venue-ical', link_licence: 'open' },
      { title: 'night-2', name: 'Testers', name_variants: ['Testers'], licence_class: 'open', source: 'example-venue-ical', link_licence: 'open' },
      { title: 'night-2', name: 'The Testers', name_variants: ['The Testers'], licence_class: 'open', source: 'example-venue-ical', link_licence: 'open' },
    ]);
    expect(await db.selectFrom('artist').select('id').execute()).toHaveLength(2);

    const links = await db
      .selectFrom('external_link')
      .innerJoin('artist', 'artist.id', 'external_link.artist_id')
      .innerJoin('source', 'source.id', 'external_link.source_id')
      .select(['artist.name', 'service', 'external_id', 'external_link.url', 'status', 'source.slug as source', 'external_link.licence_class'])
      .orderBy('external_link.url')
      .execute();
    const link = { name: 'The Testers', status: 'candidate', source: 'example-venue-ical', licence_class: 'open' };
    expect(links).toEqual([
      { ...link, service: 'musicbrainz', external_id: mbid, url: `https://musicbrainz.org/artist/${mbid}` },
      { ...link, service: 'thetesters.bandcamp.com', external_id: null, url: 'https://thetesters.bandcamp.com/' },
      { ...link, service: 'wikidata', external_id: 'Q42', url: 'https://www.wikidata.org/wiki/Q42' },
    ]);
  });

  it('does not duplicate Concerts when the same Source is fetched again', async () => {
    await loadRegistry(db, registry);
    await run();
    await aDayPasses();
    await run(serve({ [feedUrl]: () => new Response(ics + '\n') }).fetcher); // changed content, same events

    expect(await db.selectFrom('fetch').select('id').execute()).toHaveLength(2);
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

  it('respects a robots.txt that disallows the Source', async () => {
    await loadRegistry(db, registry);
    const server = serve({
      [feedUrl]: icsRoute,
      'https://example-venue.test/robots.txt': () => new Response('User-agent: *\nDisallow: /shows'),
    });
    await run(server.fetcher);

    expect(server.feedRequests()).toEqual([]);
    const fetches = await db.selectFrom('fetch').select(['body', 'error']).execute();
    expect(fetches).toEqual([{ body: null, error: 'blocked: robots.txt disallows this URL' }]);
    expect(await concerts()).toEqual([]);
  });

  it('sends the Stagepoi User-Agent on every request', async () => {
    await loadRegistry(db, registry);
    const server = serve();
    await run(server.fetcher);

    expect(server.requests.length).toBeGreaterThan(1); // opt-out files and the feed
    for (const r of server.requests) {
      expect(r.headers['user-agent']).toBe('Stagepoi/0.1 (+https://github.com/cpannwitz/stagepoi)');
    }
  });

  const html = (head: string) => () =>
    new Response(`<html><head>${head}</head><body></body></html>`, { headers: { 'content-type': 'text/html' } });

  it.each<[string, Record<string, Route>]>([
    ['robots.txt names Stagepoi', { 'https://example-venue.test/robots.txt': () => new Response('User-agent: *\nAllow: /\n\nUser-agent: Stagepoi\nDisallow: /') }],
    ['robots.txt Content-Usage', { 'https://example-venue.test/robots.txt': () => new Response('User-agent: *\nAllow: /\nContent-Usage: train-ai=n') }],
    ['ai.txt', { 'https://example-venue.test/ai.txt': () => new Response('User-Agent: *\nDisallow: /') }],
    ['tdmrep.json', { 'https://example-venue.test/.well-known/tdmrep.json': () => Response.json([{ location: '/shows*', 'tdm-reservation': 1 }]) }],
    ['tdm-reservation header', { [feedUrl]: () => new Response(ics, { headers: { 'tdm-reservation': '1' } }) }],
    ['X-Robots-Tag noai', { [feedUrl]: () => new Response(ics, { headers: { 'x-robots-tag': 'noai, noimageai' } }) }],
    ['tdm-reservation meta tag', { [feedUrl]: html('<meta name="tdm-reservation" content="1">') }],
    ['robots meta noai', { [feedUrl]: html('<meta data-x="1" name="robots" content="noindex, noai">') }],
  ])('treats %s as a TDM reservation and stores nothing', async (_, routes) => {
    await loadRegistry(db, registry);
    await run(serve({ [feedUrl]: icsRoute, ...routes }).fetcher);

    const fetches = await db.selectFrom('fetch').select(['body', 'headers', 'error']).execute();
    expect(fetches).toEqual([{ body: null, headers: null, error: expect.stringMatching(/^blocked: /) }]);
    expect(await concerts()).toEqual([]);
  });

  it('fetches a Source whose opt-out files allow Stagepoi', async () => {
    await loadRegistry(db, registry);
    await run(
      serve({
        [feedUrl]: icsRoute,
        'https://example-venue.test/robots.txt': () => new Response('User-agent: *\nDisallow: /admin\nContent-Usage: search=y'),
        'https://example-venue.test/.well-known/tdmrep.json': () => Response.json([{ location: '/news/*', 'tdm-reservation': 1 }]),
        'https://example-venue.test/ai.txt': () => new Response('User-Agent: *\nDisallow: /images/'),
      }).fetcher,
    );

    expect(await concerts()).toHaveLength(2);
  });

  it('deletes stored Fetches once a Source opts out, but keeps its Concerts', async () => {
    await loadRegistry(db, registry);
    await run();
    await db.updateTable('fetch').set({ pinned: true }).execute(); // pinned Fetches go too
    await aDayPasses();
    await run(serve({ [feedUrl]: () => new Response(ics, { headers: { 'tdm-reservation': '1' } }) }).fetcher);

    const fetches = await db.selectFrom('fetch').select(['body', 'error']).execute();
    expect(fetches).toEqual([{ body: null, error: 'blocked: tdm-reservation header' }]);
    expect(await db.selectFrom('listing').selectAll().execute()).toEqual([]);
    expect(await concerts()).toHaveLength(2); // Stagepoi's own extracted facts, not TDM copies (ADR 0005)
    expect(await db.selectFrom('source').select(['active', 'retired']).execute()).toEqual([{ active: false, retired: true }]);

    const server = serve();
    await aDayPasses();
    await run(server.fetcher);
    expect(server.feedRequests()).toEqual([]); // the page itself opted out, so it is never requested again
  });

  it('deletes unpinned Fetches older than 90 days, but keeps each Source’s newest one and its Concerts', async () => {
    await loadRegistry(db, registry);
    await run();
    await aDayPasses();
    await run(serve({ [feedUrl]: () => new Response(ics.replace('The Testers', 'The Testers (Live)')) }).fetcher);
    await db.updateTable('fetch').set({ fetched_at: sql<Date>`fetched_at - interval '91 days'` }).execute();
    await aDayPasses();
    await run(serve({ [feedUrl]: () => new Response('down', { status: 503 }) }).fetcher);

    const fetches = await db.selectFrom('fetch').select(['body', 'error']).orderBy('fetched_at').execute();
    // The newest successful Fetch stays: change detection and Concert matching still need it (ADR 0005).
    expect(fetches).toEqual([
      { body: expect.stringContaining('The Testers (Live)'), error: null },
      { body: 'down', error: 'HTTP 503' },
    ]);
    expect(await concerts()).toHaveLength(2);
  });

  it('keeps pinned Fetches however old, and lists them for their 6-monthly review', async () => {
    await loadRegistry(db, registry);
    await run();
    await db.updateTable('fetch').set({ pinned: true, fetched_at: sql<Date>`fetched_at - interval '200 days'` }).execute();
    await aDayPasses();
    await run(serve({ [feedUrl]: () => new Response(ics.replace('The Testers', 'The Testers (Live)')) }).fetcher);

    expect(await db.selectFrom('fetch').select('id').execute()).toHaveLength(2);
    expect(await pinnedFetches({ db })).toEqual([
      { source: 'example-venue-ical', url: feedUrl, fetched_at: expect.any(Date), id: expect.any(String) },
    ]);
  });

  it('deletes every Fetch of a retired Source, pinned ones too, but keeps its Concerts', async () => {
    await loadRegistry(db, registry);
    await run();
    await db.updateTable('fetch').set({ pinned: true }).execute();
    await retireSource({ db }, 'example-venue-ical');

    expect(await db.selectFrom('source').select(['active', 'retired']).execute()).toEqual([{ active: false, retired: true }]);
    // Re-enabling a retired Source means un-retiring it too: it may be fetched again only once its opt-out is gone.
    await expect(db.updateTable('source').set({ active: true }).execute()).rejects.toThrow(/source_retired_inactive/);
    expect(await db.selectFrom('fetch').select('id').execute()).toEqual([]);
    expect(await db.selectFrom('listing').select('id').execute()).toEqual([]);
    expect(await concerts()).toHaveLength(2);

    const server = serve();
    await aDayPasses();
    await run(server.fetcher);
    expect(server.feedRequests()).toEqual([]);
  });

  it('fetches each Source at most once a day', async () => {
    await loadRegistry(db, registry);
    const server = serve();
    await run(server.fetcher);
    await run(server.fetcher);
    expect(server.feedRequests()).toHaveLength(1);

    await aDayPasses();
    await run(server.fetcher);
    expect(server.feedRequests()).toHaveLength(2);
  });

  it('counts failed attempts towards the daily limit', async () => {
    await loadRegistry(db, registry);
    const server = serve({ [feedUrl]: () => new Response('oops', { status: 500 }) });
    await run(server.fetcher);
    await run(server.fetcher);

    expect(server.feedRequests()).toHaveLength(1);
    const fetches = await db.selectFrom('fetch').select(['status', 'error']).execute();
    expect(fetches).toEqual([{ status: 500, error: 'HTTP 500' }]);
  });

  it('skips storing and extracting unchanged content', async () => {
    await loadRegistry(db, registry);
    await run();
    await aDayPasses();
    await run();

    expect(await db.selectFrom('fetch').select('id').execute()).toHaveLength(1);
    expect(await db.selectFrom('listing').select('id').execute()).toHaveLength(3);
  });

  it('sends conditional requests and skips a 304 Not Modified', async () => {
    await loadRegistry(db, registry);
    const validators = { etag: '"v1"', 'last-modified': 'Tue, 01 Dec 2026 06:00:00 GMT' };
    const server = serve({
      [feedUrl]: (init) => {
        const headers = init.headers as Record<string, string>;
        return headers['if-none-match'] === '"v1"' ? new Response(null, { status: 304 }) : new Response(ics, { headers: validators });
      },
    });
    await run(server.fetcher);
    await aDayPasses();
    await run(server.fetcher);

    expect(server.feedRequests().map((r) => [r.headers['if-none-match'], r.headers['if-modified-since']])).toEqual([
      [undefined, undefined],
      ['"v1"', 'Tue, 01 Dec 2026 06:00:00 GMT'],
    ]);
    expect(await db.selectFrom('fetch').select('id').execute()).toHaveLength(1);
  });

  const otherUrl = 'https://other-venue.test/events.ics';
  const twoSources: Registry = {
    cities: [
      {
        ...registry.cities[0]!,
        venues: [
          ...registry.cities[0]!.venues,
          {
            slug: 'other-venue',
            name: 'Other Venue',
            sources: [{ ...registry.cities[0]!.venues[0]!.sources[0]!, slug: 'other-venue-ical', url: otherUrl }],
          },
        ],
      },
    ],
  };

  it('fetches a single Source on demand', async () => {
    await loadRegistry(db, twoSources);
    const server = serve({ [feedUrl]: icsRoute, [otherUrl]: icsRoute });
    const outcomes = await fetchSources({ db, fetcher: server.fetcher, hostDelayMs: 0 }, { source: 'other-venue-ical' });

    expect(outcomes).toEqual([{ source: 'other-venue-ical', outcome: 'stored' }]);
    expect(server.requests.map((r) => r.url)).not.toContain(feedUrl);
  });

  it('reports each Source outcome, with the error of failed ones', async () => {
    await loadRegistry(db, twoSources);
    const server = serve({ [feedUrl]: icsRoute, [otherUrl]: () => new Response('down', { status: 502 }) });
    const deps = { db, fetcher: server.fetcher, hostDelayMs: 0 };

    expect(await fetchSources(deps)).toEqual(
      expect.arrayContaining([
        { source: 'example-venue-ical', outcome: 'stored' },
        { source: 'other-venue-ical', outcome: 'failed', error: 'HTTP 502' },
      ]),
    );
    await aDayPasses();
    expect(await fetchSources(deps)).toEqual(
      expect.arrayContaining([
        { source: 'example-venue-ical', outcome: 'unchanged' },
        { source: 'other-venue-ical', outcome: 'failed', error: 'HTTP 502' },
      ]),
    );
    expect(await fetchSources(deps)).toEqual([]); // both already fetched today
  });

  it('sums up each run: Sources, Listings, Concerts and LLM cost', async () => {
    await loadRegistry(db, twoSources);
    const down = () => new Response('down', { status: 502 });
    const summary = await run(serve({ [feedUrl]: icsRoute, [otherUrl]: down }).fetcher);

    expect(summary).toEqual({
      sources: { stored: 1, unchanged: 0, failed: 1, blocked: 0 },
      failures: [{ source: 'other-venue-ical', outcome: 'failed', error: 'HTTP 502' }],
      listings: { created: 2, failed: 1, unclassified: 0, unparsedTimeText: 0 },
      concerts: { new: 2, updated: 0, needingReview: 0 },
      llmCostUsd: llmCallCost, // one is-music call for the feed's Listings
    });

    await aDayPasses();
    const renamed: Route = () => new Response(ics.replace('SUMMARY:The Testers', 'SUMMARY:The Testers (acoustic)'));
    expect(await run(serve({ [feedUrl]: renamed, [otherUrl]: down }).fetcher)).toMatchObject({
      sources: { stored: 1, unchanged: 0, failed: 1, blocked: 0 },
      listings: { created: 2, failed: 1, unclassified: 0 },
      concerts: { new: 0, updated: 1, needingReview: 0 },
    });
  });

  it('reviews a Concert whose start sits in free text only when the time could not be read, and counts those (issue #47)', async () => {
    const pageUrl = 'https://free-text.test/';
    const page = `<ul>
      <li><b>Read Times</b><time datetime="2026-12-12">Sa</time><p>Einlass 19:00 Uhr | Beginn: 20 Uhr</p></li>
      <li><b>Doors Only</b><time datetime="2026-12-13">So</time><p>Einlass: 19 Uhr</p></li>
      <li><b>Unread Time</b><time datetime="2026-12-14">Mo</time><p>Los geht's gegen 20 Uhr</p></li>
    </ul>`;
    const config = { items: 'li', fields: { title: 'b', startAt: 'time@datetime', timeText: 'p' }, date: String.raw`(?<year>\d{4})-(?<month>\d{2})-(?<day>\d{2})` };
    await loadRegistry(db, {
      cities: [{ ...registry.cities[0]!, venues: [{ slug: 'free-text', name: 'Free Text', sources: [{ slug: 'free-text-html', format: 'html', url: pageUrl, sourceRank: 'venue', language: 'de', licenceClass: 'open', config }] }] }],
    });
    const summary = await run(serve({ [pageUrl]: () => new Response(page) }).fetcher);

    expect(summary.listings).toEqual({ created: 3, failed: 0, unclassified: 0, unparsedTimeText: 1 });
    const reviewed = await db.selectFrom('concert').select(['title', 'start_at', 'review_reasons']).orderBy('title').execute();
    expect(reviewed).toEqual([
      { title: 'Doors Only', start_at: null, review_reasons: [] },
      { title: 'Read Times', start_at: new Date('2026-12-12T19:00:00Z'), review_reasons: [] },
      { title: 'Unread Time', start_at: null, review_reasons: ['single shaky Listing: no start time'] },
    ]);
  });

  it('waits between requests to the same host', async () => {
    await loadRegistry(db, registry);
    const server = serve();
    await runPipeline({ db, fetcher: server.fetcher, hostDelayMs: 50 });

    const gaps = server.requests.slice(1).map((r, i) => r.at - server.requests[i]!.at);
    expect(gaps.length).toBeGreaterThan(0);
    for (const gap of gaps) expect(gap).toBeGreaterThanOrEqual(49); // timer granularity
  });

  it('records an unreachable robots.txt as a failure and keeps earlier Fetches', async () => {
    await loadRegistry(db, registry);
    await run();
    await aDayPasses();
    const server = serve({ [feedUrl]: icsRoute, 'https://example-venue.test/robots.txt': () => new Response('', { status: 503 }) });
    await run(server.fetcher);

    expect(server.feedRequests()).toEqual([]);
    const fetches = await db.selectFrom('fetch').select(['status', 'error']).orderBy('fetched_at').execute();
    expect(fetches).toEqual([
      { status: 200, error: null },
      { status: null, error: 'robots.txt is unreachable (HTTP 503)' },
    ]);
  });

  it('checks opt-outs before following a redirect', async () => {
    await loadRegistry(db, registry);
    const target = 'https://example-venue.test/private/shows.ics';
    const server = serve({
      [feedUrl]: () => new Response(null, { status: 301, headers: { location: '/private/shows.ics' } }),
      [target]: icsRoute,
      'https://example-venue.test/robots.txt': () => new Response('User-agent: *\nDisallow: /private/'),
    });
    await run(server.fetcher);

    expect(server.requests.map((r) => r.url)).not.toContain(target);
    const fetches = await db.selectFrom('fetch').select(['body', 'error']).execute();
    expect(fetches).toEqual([{ body: null, error: 'blocked: robots.txt disallows this URL' }]);
  });

  it('follows an allowed redirect and stores the target', async () => {
    await loadRegistry(db, registry);
    await run(
      serve({
        [feedUrl]: () => new Response(null, { status: 302, headers: { location: 'https://cdn.example-venue.test/shows.ics' } }),
        'https://cdn.example-venue.test/shows.ics': icsRoute,
      }).fetcher,
    );

    expect(await concerts()).toHaveLength(2);
  });
});

describe('followed pages', () => {
  // Like Chemiefabrik: a programme page linking per-Concert pages that carry the JSON-LD.
  const home = 'https://linking-venue.test/';
  const gig = (n: number, title: string) =>
    `<script type="application/ld+json">{"@type":"MusicEvent","url":"https://linking-venue.test/gigs/${n}/","name":"${title}","startDate":"2099-12-1${n}T20:00"}</script>`;
  const homepage = `<a class="gig" href="/gigs/1/">One</a> <a class="gig" href="gigs/2/#tickets">Two</a>
    <a class="gig" href="/gigs/1/">One again</a> <a class="gig" href="https://tickets.test/gigs/3/">Elsewhere</a> <a href="/about/">About</a>`;
  const routes: Record<string, Route> = {
    [home]: () => new Response(homepage, { headers: { 'content-type': 'text/html' } }),
    [`${home}gigs/1/`]: () => new Response(gig(1, 'First Gig'), { headers: { 'content-type': 'text/html' } }),
    [`${home}gigs/2/`]: () => new Response(gig(2, 'Second Gig'), { headers: { 'content-type': 'text/html' } }),
  };
  const linking: Registry = {
    cities: [
      {
        ...registry.cities[0]!,
        venues: [
          {
            slug: 'linking-venue',
            name: 'Linking Venue',
            sources: [{ slug: 'linking-venue-json-ld', format: 'json_ld', url: home, sourceRank: 'venue', language: 'de', licenceClass: 'open', config: { follow: 'a.gig' } }],
          },
        ],
      },
    ],
  };

  it("turns a programme page's linked Concert pages into Concerts, each page its own Fetch", async () => {
    await loadRegistry(db, linking);
    const server = serve(routes);
    const summary = await run(server.fetcher);

    expect(summary.sources).toEqual({ stored: 1, unchanged: 0, failed: 0, blocked: 0 });
    // Same-site links only, each once: never the ticket shop, never an unselected link.
    expect(server.requests.map((r) => r.url).filter((u) => !u.endsWith('.txt') && !u.endsWith('.json'))).toEqual([home, `${home}gigs/1/`, `${home}gigs/2/`]);
    expect((await db.selectFrom('fetch').select('url').orderBy('fetched_at').execute()).map((f) => f.url)).toEqual([home, `${home}gigs/1/`, `${home}gigs/2/`]);
    // One Concert page lacking the other's Concert doesn't make that Concert look dropped.
    expect(await db.selectFrom('concert').select(['title', 'lifecycle_status']).orderBy('local_date').execute()).toEqual([
      { title: 'First Gig', lifecycle_status: 'scheduled' },
      { title: 'Second Gig', lifecycle_status: 'scheduled' },
    ]);
  });

  it('sends each page its own conditional request, and follows the links of an unchanged programme page', async () => {
    await loadRegistry(db, linking);
    const conditional = (route: Route, etag: string): Route => (init) => {
      if ((init.headers as Record<string, string>)['if-none-match'] === etag) return new Response(null, { status: 304 });
      const res = route(init);
      res.headers.set('etag', etag);
      return res;
    };
    const server = serve(Object.fromEntries(Object.entries(routes).map(([url, route]) => [url, conditional(route, `"${url}"`)])));
    await run(server.fetcher);
    await aDayPasses();
    const summary = await run(server.fetcher);

    expect(summary.sources).toEqual({ stored: 0, unchanged: 1, failed: 0, blocked: 0 });
    expect(server.requests.slice(-3).map((r) => [r.url, r.headers['if-none-match']])).toEqual([
      [home, `"${home}"`],
      [`${home}gigs/1/`, `"${home}gigs/1/"`],
      [`${home}gigs/2/`, `"${home}gigs/2/"`],
    ]);
    expect(await db.selectFrom('fetch').select('id').execute()).toHaveLength(3);
  });

  it('reports a programme page whose follow selector matches no links, and a followed page that failed', async () => {
    await loadRegistry(db, linking);
    const summary = await run(serve({ ...routes, [home]: () => new Response('<p>redesigned</p>') }).fetcher);
    expect(summary.failures).toEqual([{ source: 'linking-venue-json-ld', outcome: 'failed', error: 'follow selector a.gig matched no links' }]);

    await aDayPasses();
    const broken = await run(serve({ ...routes, [`${home}gigs/2/`]: () => new Response('oops', { status: 500 }) }).fetcher);
    expect(broken.failures).toEqual([{ source: 'linking-venue-json-ld', outcome: 'failed', error: `${home}gigs/2/: HTTP 500` }]);
    expect(await db.selectFrom('concert').select('title').execute()).toEqual([{ title: 'First Gig' }]);
  });

  it("keeps a followed page's newest Fetch past 90 days while its Concert is upcoming", async () => {
    await loadRegistry(db, linking);
    const past = { ...routes, [`${home}gigs/2/`]: () => new Response(gig(2, 'Old Gig').replace('2099', '2020')) };
    await run(serve(past).fetcher);
    await db.updateTable('fetch').set({ fetched_at: sql<Date>`fetched_at - interval '91 days'` }).execute();
    await aDayPasses();
    await run(serve(past).fetcher); // nothing changed, so nothing new is stored

    // Both pages still to be fetched keep their validators; the page of the Concert that's over expires.
    expect((await db.selectFrom('fetch').select('url').orderBy('fetched_at').execute()).map((f) => f.url)).toEqual([home, `${home}gigs/1/`]);
  });
});

describe('re-extraction', () => {
  const apiUrl = 'https://api-venue.test/feed';
  const apiRegistry = (config: Record<string, unknown>): Registry => ({
    cities: [
      {
        ...registry.cities[0]!,
        venues: [
          {
            slug: 'api-venue',
            name: 'API Venue',
            sources: [{ slug: 'api-venue-json', format: 'json_api', url: apiUrl, sourceRank: 'venue', language: 'de', licenceClass: 'open', config }],
          },
        ],
      },
    ],
  });
  const api = JSON.stringify({ data: [{ id: 7, name: 'API Gig', begins: '2026-12-14 20:00', acts: ['The Testers'] }] });
  const apiServer = () => serve({ [apiUrl]: () => new Response(api) }).fetcher;

  it('turns a failed Fetch into Concerts once its Source config is fixed', async () => {
    await loadRegistry(db, apiRegistry({ items: 'data' })); // no field paths: the reader can't read the Fetch
    await run(apiServer());
    expect(await db.selectFrom('listing').select('extraction_status').execute()).toEqual([{ extraction_status: 'failed' }]);

    await loadRegistry(db, apiRegistry({ items: 'data', fields: { sourceKey: 'id', title: 'name', startAt: 'begins', artists: 'acts[]' } }));
    await reextractFetches({ db, model: llm() }, { failed: true });

    expect(await db.selectFrom('listing').select('extraction_status').execute()).toEqual([{ extraction_status: 'ok' }]);
    expect((await concerts()).map((c) => c.title)).toEqual(['API Gig']);
    expect(await db.selectFrom('concert_artist').select('artist_id').execute()).toHaveLength(1);
  });

  it('changes nothing when an ok Fetch is re-extracted', async () => {
    const config = { items: 'data', fields: { sourceKey: 'id', title: 'name', startAt: 'begins', artists: 'acts[]' } };
    await loadRegistry(db, apiRegistry(config));
    await run(apiServer());
    const state = async () => ({
      concerts: await db.selectFrom('concert').selectAll().execute(),
      listings: await db.selectFrom('listing').select(['concert_id', 'source_key', 'extraction_status', 'title']).execute(),
      artists: await db.selectFrom('artist').selectAll().execute(),
      concertArtists: await db.selectFrom('concert_artist').selectAll().execute(),
      externalLinks: await db.selectFrom('external_link').selectAll().execute(),
    });
    const before = await state();
    expect(before.concertArtists).toHaveLength(1);

    await reextractFetches({ db }, { source: 'api-venue-json' });

    expect(await state()).toEqual(before);
  });
});

describe('dedupe across Sources', () => {
  const venueUrl = 'https://example-venue.test/api/shows';
  const shopUrl = 'https://tickets.test/api/example-venue';
  const config = { fields: { sourceKey: 'id', title: 'title', startAt: 'start', endAt: 'end', sourceUrl: 'url', artists: 'artists[]', ticketUrl: 'tickets' } };
  const source = (slug: string, url: string, sourceRank: 'venue' | 'ticket_shop') =>
    ({ slug, format: 'json_api', url, sourceRank, language: 'de', licenceClass: sourceRank === 'venue' ? 'open' : 'non_commercial', config }) as const;
  const withShop: Registry = {
    cities: [
      {
        ...registry.cities[0]!,
        venues: [
          {
            slug: 'example-venue',
            name: 'Example Venue',
            sources: [source('example-venue-api', venueUrl, 'venue'), source('example-venue-tickets', shopUrl, 'ticket_shop')],
          },
        ],
      },
    ],
  };

  /** One Listing as a JSON API item; times are wall-clock in Dresden, or just a date. */
  interface Item {
    id: string;
    title: string;
    start: string;
    end?: string;
    url?: string;
    artists?: string[];
    tickets?: string;
  }
  const serveSources = (venue: Item[], shop: Item[] = []) =>
    serve({ [venueUrl]: () => Response.json(venue), [shopUrl]: () => Response.json(shop) }).fetcher;
  const nextDay = async (venue: Item[], shop: Item[] = []) => {
    await aDayPasses();
    await run(serveSources(venue, shop));
  };

  const concertRows = () =>
    db
      .selectFrom('concert')
      .select(['id', 'title', 'local_date', 'start_at', 'end_at', 'source_url', 'licence_class', 'review_status', 'review_reasons'])
      .orderBy(['start_at', 'title'])
      .execute();

  it('merges Listings of the same Concert from different Sources', async () => {
    await loadRegistry(db, withShop);
    await run(serveSources([{ id: 'v1', title: 'The Testers', start: '2026-12-12 20:00' }], [{ id: 's1', title: 'The Testers', start: '2026-12-12 19:30' }]));

    const rows = await concertRows();
    expect(rows).toHaveLength(1);
    const linked = await db.selectFrom('listing').select('concert_id').execute();
    expect(linked).toEqual([{ concert_id: rows[0]!.id }, { concert_id: rows[0]!.id }]);
  });

  it('takes the facts from the highest Source Rank, whichever Source came first', async () => {
    await loadRegistry(db, withShop);
    const shop = { id: 's1', title: 'THE TESTERS – Tour 2026', start: '2026-12-12 19:30', end: '2026-12-12 23:00', url: 'https://tickets.test/s1' };
    await run(serveSources([], [shop]));
    await nextDay([{ id: 'v1', title: 'The Testers', start: '2026-12-12 20:00', url: 'https://example-venue.test/v1' }], [shop]);

    expect(await concertRows()).toEqual([
      {
        id: expect.any(String),
        title: 'The Testers',
        local_date: '2026-12-12',
        start_at: new Date('2026-12-12T19:00:00Z'),
        end_at: null, // not mixed in from the ticket shop: all facts carry one Source and licence class
        source_url: 'https://example-venue.test/v1',
        licence_class: 'open',
        review_status: 'accepted',
        review_reasons: [],
      },
    ]);
  });

  it('accepts a Concert several Sources agree on, or a sound one from the Venue; a single shaky Listing needs review', async () => {
    await loadRegistry(db, withShop);
    await run(
      serveSources(
        [
          { id: 'v1', title: 'Agreed', start: '2026-12-10 20:00' },
          { id: 'v2', title: 'Venue only', start: '2026-12-11 20:00' },
          { id: 'v3', title: 'No start time', start: '2026-12-12' },
        ],
        [
          { id: 's1', title: 'Agreed', start: '2026-12-10 20:00' },
          { id: 's4', title: 'Ticket shop only', start: '2026-12-13 20:00' },
        ],
      ),
    );

    expect((await concertRows()).map(({ title, review_status, review_reasons }) => ({ title, review_status, review_reasons }))).toEqual([
      { title: 'Agreed', review_status: 'accepted', review_reasons: [] },
      { title: 'Venue only', review_status: 'accepted', review_reasons: [] },
      { title: 'Ticket shop only', review_status: 'needs_review', review_reasons: ["single shaky Listing: not the Venue's own Source"] },
      { title: 'No start time', review_status: 'needs_review', review_reasons: ['single shaky Listing: no start time'] }, // all-day: sorted last
    ]);
  });

  it('sends a Concert to review when its Sources disagree on the date', async () => {
    await loadRegistry(db, withShop);
    // Far in the future: a key's Concert that is already over counts as an earlier night instead.
    const venue = [{ id: 'v1', title: 'The Testers', start: '2099-12-12 20:00' }];
    await run(serveSources(venue, [{ id: 's1', title: 'The Testers', start: '2099-12-12 20:00' }]));
    await nextDay(venue, [{ id: 's1', title: 'The Testers', start: '2099-12-13 20:00' }]);

    expect((await concertRows()).map(({ local_date, review_status, review_reasons }) => ({ local_date, review_status, review_reasons }))).toEqual([
      { local_date: '2099-12-12', review_status: 'needs_review', review_reasons: ['Sources disagree on the date'] }, // the Venue's date stands
    ]);
  });

  it('keeps the Ticket Offers from all its Listings, each with its Source', async () => {
    await loadRegistry(db, withShop);
    await run(
      serveSources(
        [{ id: 'v1', title: 'The Testers', start: '2026-12-12 20:00', tickets: 'https://example-venue.test/box-office' }],
        [{ id: 's1', title: 'The Testers', start: '2026-12-12 20:00', tickets: 'https://tickets.test/s1/buy' }],
      ),
    );

    const offers = await db
      .selectFrom('ticket_offer')
      .innerJoin('source', 'source.id', 'ticket_offer.source_id')
      .select(['ticket_offer.url', 'source.slug as source', 'ticket_offer.licence_class'])
      .orderBy('ticket_offer.url')
      .execute();
    expect(offers).toEqual([
      { url: 'https://example-venue.test/box-office', source: 'example-venue-api', licence_class: 'open' },
      { url: 'https://tickets.test/s1/buy', source: 'example-venue-tickets', licence_class: 'non_commercial' },
    ]);
  });

  it('keeps one row per linked offer and one per linkless door price, updated when the price changes', async () => {
    const feed = 'https://door-venue.test/feed';
    await loadRegistry(db, {
      cities: [
        {
          ...registry.cities[0]!,
          venues: [{ slug: 'door-venue', name: 'Door Venue', sources: [{ slug: 'door-venue-json-ld', format: 'json_ld', url: feed, sourceRank: 'venue', language: 'de', licenceClass: 'open' }] }],
        },
      ],
    });
    const page = (door: string) =>
      `<script type="application/ld+json">${JSON.stringify({
        '@type': 'MusicEvent',
        url: 'https://door-venue.test/1',
        name: 'Door Gig',
        startDate: '2099-12-13T20:00',
        offers: [
          { url: 'https://tickets.test/1', price: '20.00', priceCurrency: 'EUR' },
          { name: 'Abendkasse', price: door, priceCurrency: 'EUR' },
          { name: 'Vorverkauf', price: '18.00', priceCurrency: 'EUR' }, // linkless, no availability
        ],
      })}</script>`;
    const offers = () => db.selectFrom('ticket_offer').select(['url', 'price', 'availability']).orderBy('url').orderBy('price').execute();

    await run(serve({ [feed]: () => new Response(page('25.00')) }).fetcher);
    await aDayPasses();
    await run(serve({ [feed]: () => new Response(page('25.00')) }).fetcher);
    await aDayPasses();
    await run(serve({ [feed]: () => new Response(page('28.00')) }).fetcher);

    expect(await offers()).toEqual([
      { url: 'https://tickets.test/1', price: '20', availability: null },
      { url: null, price: '18', availability: null },
      { url: null, price: '28', availability: 'at_door_only' },
    ]);
  });

  it('lets Artist names break ties, and leaves pairs it cannot decide to the LLM judge', async () => {
    await loadRegistry(db, withShop);
    await run(
      serveSources(
        [
          { id: 'v1', title: 'Early show', start: '2026-12-12 19:00', artists: ['The Testers'] },
          { id: 'v2', title: 'Late show', start: '2026-12-12 20:30' }, // near s1 too, Artists unknown
          { id: 'v3', title: 'Floor one', start: '2026-12-13 20:00', artists: ['Third Band'] },
        ],
        [
          { id: 's1', title: 'Testers live', start: '2026-12-12 20:00', artists: ['the testers'] }, // near both, an Artist decides
          { id: 's3', title: 'Floor two', start: '2026-12-13 20:00', artists: ['Fourth Band'] }, // same time, other Artists
        ],
      ),
    );

    const rows = await concertRows();
    expect(rows.map(({ title, review_status, review_reasons }) => ({ title, review_status, review_reasons }))).toEqual([
      { title: 'Early show', review_status: 'accepted', review_reasons: [] },
      { title: 'Late show', review_status: 'accepted', review_reasons: [] },
      { title: 'Floor one', review_status: 'needs_review', review_reasons: ['maybe the same Concert as another one, waiting for the LLM judge'] },
      {
        title: 'Floor two',
        review_status: 'needs_review',
        review_reasons: ['maybe the same Concert as another one, waiting for the LLM judge', "single shaky Listing: not the Venue's own Source"],
      },
    ]);
    const id = (title: string) => rows.find((r) => r.title === title)!.id;
    expect(await db.selectFrom('concert_pair').select(['concert_id', 'other_concert_id']).execute()).toEqual([{ concert_id: id('Floor two'), other_concert_id: id('Floor one') }]);
  });

  describe('LLM judge', () => {
    // Same Venue, date and time, different Artists: the identity rule can't decide.
    const floorOne = { id: 'v3', title: 'Floor one', start: '2026-12-13 20:00', artists: ['Third Band'] };
    const floorTwo = { id: 's3', title: 'Floor two', start: '2026-12-13 20:00', artists: ['Fourth Band'] };
    const judged = async (judgement: Judgement) => {
      await loadRegistry(db, withShop);
      await runPipeline({ db, fetcher: serveSources([floorOne], [floorTwo]), model: llm([], judgement), hostDelayMs: 0 });
      const rows = await db.selectFrom('concert').select(['id', 'title', 'review_status', 'review_reasons', 'merged_into']).orderBy('title').execute();
      const pairs = await db.selectFrom('concert_pair').select(['judgement', 'judgement_reason']).execute();
      return { rows, pairs, id: (title: string) => rows.find((r) => r.title === title)!.id };
    };

    it('merges a pair it calls the same Concert into the earlier Concert, keeping the other ID', async () => {
      const { rows, pairs, id } = await judged({ verdict: 'same', reason: 'Fourth Band is the same act under its tour name' });

      expect(rows.map(({ title, review_status, review_reasons, merged_into }) => ({ title, review_status, review_reasons, merged_into }))).toEqual([
        { title: 'Floor one', review_status: 'accepted', review_reasons: [], merged_into: null },
        {
          title: 'Floor two',
          review_status: 'rejected',
          review_reasons: ['the same Concert as another one, says the LLM judge: Fourth Band is the same act under its tour name'],
          merged_into: id('Floor one'),
        },
      ]);
      expect(await db.selectFrom('listing').select('concert_id').execute()).toEqual([{ concert_id: id('Floor one') }, { concert_id: id('Floor one') }]);
      const artists = await db
        .selectFrom('concert_artist')
        .innerJoin('artist', 'artist.id', 'concert_artist.artist_id')
        .select('artist.name')
        .where('concert_artist.concert_id', '=', id('Floor one'))
        .orderBy('artist.name')
        .execute();
      expect(artists.map((a) => a.name)).toEqual(['Fourth Band', 'Third Band']);
      expect(pairs).toEqual([{ judgement: 'same', judgement_reason: 'Fourth Band is the same act under its tour name' }]);
    });

    it('keeps two Concerts it calls different, and takes them out of review for it', async () => {
      const { rows, pairs } = await judged({ verdict: 'different', reason: 'two bands, two rooms' });

      expect(rows.map(({ title, review_status, review_reasons, merged_into }) => ({ title, review_status, review_reasons, merged_into }))).toEqual([
        { title: 'Floor one', review_status: 'accepted', review_reasons: [], merged_into: null },
        { title: 'Floor two', review_status: 'needs_review', review_reasons: ["single shaky Listing: not the Venue's own Source"], merged_into: null },
      ]);
      expect(pairs).toEqual([{ judgement: 'different', judgement_reason: 'two bands, two rooms' }]);
    });

    it('leaves both Concerts in review with its reason when unsure, and asks only once', async () => {
      const { rows, pairs } = await judged({ verdict: 'unsure', reason: 'no Artists in common, but the same time' });
      const unsure = 'maybe the same Concert as another one, the LLM judge is unsure: no Artists in common, but the same time';

      expect(rows.map(({ title, review_status, review_reasons }) => ({ title, review_status, review_reasons }))).toEqual([
        { title: 'Floor one', review_status: 'needs_review', review_reasons: [unsure] },
        { title: 'Floor two', review_status: 'needs_review', review_reasons: [unsure, "single shaky Listing: not the Venue's own Source"] },
      ]);
      expect(pairs).toEqual([{ judgement: 'unsure', judgement_reason: 'no Artists in common, but the same time' }]);

      await aDayPasses();
      const again = await runPipeline({ db, fetcher: serveSources([floorOne], [floorTwo]), model: llm([], { verdict: 'same', reason: 'asked twice' }), hostDelayMs: 0 });
      expect(again.llmCostUsd).toBe(0); // nothing new to classify, and the pair isn't judged again
      expect(await db.selectFrom('concert').select('title').where('merged_into', 'is', null).orderBy('title').execute()).toEqual([
        { title: 'Floor one' },
        { title: 'Floor two' },
      ]);
    });

    it('asks only about pairs the identity rule cannot decide', async () => {
      await loadRegistry(db, withShop);
      const clear = { title: 'The Testers', start: '2026-12-12 20:00', artists: ['The Testers'] };
      const summary = await runPipeline({
        db,
        fetcher: serveSources([floorOne, { id: 'v1', ...clear }], [floorTwo, { id: 's1', ...clear }]),
        model: llm([], { verdict: 'different', reason: 'two rooms' }),
        hostDelayMs: 0,
      });

      expect(summary.llmCostUsd).toBeCloseTo(3 * llmCallCost); // one classification per Source, one judgement
    });

    it('settles the other look-alikes of a Concert it merges: its Listing was one Concert, not several', async () => {
      await loadRegistry(db, withShop);
      const floorThree = { id: 'v4', title: 'Floor three', start: '2026-12-13 20:00', artists: ['Fifth Band'] };
      // Floor two is Floor one under another name, and could be anything next to Floor three.
      const judge = ({ a, b }: { a: ConcertToJudge['listings']; b: ConcertToJudge['listings'] }) =>
        [...a, ...b].some((l) => l.artists.includes('Third Band'))
          ? ({ verdict: 'same', reason: 'renamed' }) as const
          : ({ verdict: 'unsure', reason: 'no idea' }) as const;
      await runPipeline({ db, fetcher: serveSources([floorOne, floorThree], [floorTwo]), model: llm([], judge), hostDelayMs: 0 });

      const rows = await db.selectFrom('concert').select(['title', 'review_status', 'merged_into']).orderBy('title').execute();
      expect(rows.map(({ title, review_status, merged_into }) => ({ title, review_status, merged: !!merged_into }))).toEqual([
        { title: 'Floor one', review_status: 'accepted', merged: false },
        { title: 'Floor three', review_status: 'accepted', merged: false },
        { title: 'Floor two', review_status: 'rejected', merged: true },
      ]);
      const pairs = await db
        .selectFrom('concert_pair')
        .innerJoin('concert', 'concert.id', 'concert_pair.other_concert_id')
        .select(['concert.title', 'concert_pair.judgement'])
        .orderBy('concert.title')
        .execute();
      expect(pairs).toEqual([
        { title: 'Floor one', judgement: 'same' },
        { title: 'Floor three', judgement: 'different' },
      ]);
    });

    it("leaves a pair alone once the founder has decided on one of its Concerts", async () => {
      await loadRegistry(db, withShop);
      await run(serveSources([floorOne], [floorTwo])); // the judge is down
      await db.updateTable('concert').set({ review_decision: 'accepted' }).where('title', '=', 'Floor two').execute();

      await aDayPasses();
      const summary = await runPipeline({ db, fetcher: serveSources([floorOne], [floorTwo]), model: llm([], { verdict: 'same', reason: 'renamed' }), hostDelayMs: 0 });

      expect(summary.llmCostUsd).toBe(0);
      expect(await db.selectFrom('concert').select('title').where('merged_into', 'is', null).orderBy('title').execute()).toEqual([
        { title: 'Floor one' },
        { title: 'Floor two' },
      ]);
    });
  });

  it('makes one Concert per night of a series, and one for an all-nighter or a multi-day festival', async () => {
    await loadRegistry(db, withShop);
    const nights = (prefix: string) =>
      ['10', '11', '12'].map((d) => ({ id: `${prefix}${d}`, title: 'Residency', start: `2026-12-${d} 20:00` }));
    const allNighter = { title: 'Rave', start: '2026-12-19 23:00', end: '2026-12-20 07:00' };
    const festival = { id: 'v-fest', title: 'Festival', start: '2026-12-26 14:00', end: '2026-12-28 23:00' };
    await run(serveSources([...nights('v'), { id: 'v-rave', ...allNighter }, festival], [...nights('s'), { id: 's-rave', ...allNighter }]));

    expect((await concertRows()).map(({ local_date, end_at, review_status }) => ({ local_date, end_at, review_status }))).toEqual([
      { local_date: '2026-12-10', end_at: null, review_status: 'accepted' },
      { local_date: '2026-12-11', end_at: null, review_status: 'accepted' },
      { local_date: '2026-12-12', end_at: null, review_status: 'accepted' },
      { local_date: '2026-12-19', end_at: new Date('2026-12-20T06:00:00Z'), review_status: 'accepted' },
      { local_date: '2026-12-26', end_at: new Date('2026-12-28T22:00:00Z'), review_status: 'accepted' },
    ]);
    expect(await db.selectFrom('listing').select('id').where('concert_id', 'is', null).execute()).toEqual([]);
  });

  it('keeps one Concert when a Source changes its key for it between Fetches', async () => {
    await loadRegistry(db, withShop);
    await run(serveSources([{ id: 'https://example-venue.test/gigs#2026-12-12T20:00', title: 'The Testers', start: '2026-12-12 20:00' }]));
    const [before] = await concertRows();
    await nextDay([{ id: 'https://example-venue.test/gigs/testers', title: 'The Testers', start: '2026-12-12 20:00' }]);

    expect(await concertRows()).toEqual([before]); // same id, nothing deleted
  });

  it('makes a new Concert when a series reuses its key for the next night', async () => {
    await loadRegistry(db, withShop);
    await run(serveSources([{ id: 'https://example-venue.test/jazz-tuesday', title: 'Jazz Tuesday', start: '2026-01-06 20:00' }]));
    await nextDay([{ id: 'https://example-venue.test/jazz-tuesday', title: 'Jazz Tuesday', start: '2099-01-06 20:00' }]);

    expect((await concertRows()).map((c) => c.local_date)).toEqual(['2026-01-06', '2099-01-06']);
  });

  describe('Lifecycle Status and special cases', () => {
    const statuses = () =>
      db
        .selectFrom('concert')
        .select(['title', 'lifecycle_status', 'review_status', 'review_reasons'])
        .orderBy(['local_date', 'title'])
        .execute();
    // Far in the future, so the Concerts aren't over when they're fetched again.
    const a = { id: 'v1', title: 'The Testers', start: '2099-12-12 20:00' };
    const b = { id: 'v2', title: 'Other Band', start: '2099-12-13 20:00' };

    it('marks a Concert missing from a fresh Fetch of its Source unconfirmed for review, never cancelled', async () => {
      await loadRegistry(db, withShop);
      const over = { id: 'v0', title: 'Last Year', start: '2026-01-06 20:00' };
      await run(serveSources([over, a, b]));
      await nextDay([b]);

      expect(await statuses()).toEqual([
        { title: 'Last Year', lifecycle_status: 'scheduled', review_status: 'accepted', review_reasons: [] }, // over, so naturally gone
        { title: 'The Testers', lifecycle_status: 'unconfirmed', review_status: 'needs_review', review_reasons: ['missing from the latest Fetch of a Source that listed it'] },
        { title: 'Other Band', lifecycle_status: 'scheduled', review_status: 'accepted', review_reasons: [] },
      ]);

      await nextDay([]); // an empty Fetch says nothing about single Concerts
      expect((await statuses()).map((c) => c.lifecycle_status)).toEqual(['scheduled', 'unconfirmed', 'scheduled']);
      await nextDay([a, b]); // back again
      expect((await statuses()).map((c) => c.lifecycle_status)).toEqual(['scheduled', 'scheduled', 'scheduled']);
    });

    it('ignores a Concert dropped once it has started, or dropped only by a lower-ranked Source', async () => {
      await loadRegistry(db, withShop);
      const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin' }).format(new Date());
      const tonight = { id: 'v0', title: 'Tonight', start: `${today} 00:00` }; // started already, still today
      await run(serveSources([tonight, a], [{ ...a, id: 's1' }]));
      await nextDay([a], []); // the shop sold out and took it down; the Venue still lists it

      expect((await statuses()).map(({ title, lifecycle_status, review_status }) => [title, lifecycle_status, review_status])).toEqual([
        ['Tonight', 'scheduled', 'accepted'],
        ['The Testers', 'scheduled', 'accepted'],
      ]);
    });

    it('sets the Lifecycle Status from explicit cancelled, postponed and moved wording', async () => {
      await loadRegistry(db, withShop);
      const cancelled = { id: 'v3', title: 'ABGESAGT: Gone Band', start: '2099-12-01 20:00' };
      await run(
        serveSources([
          cancelled,
          { id: 'v4', title: 'Later Band – verschoben', start: '2099-12-02 20:00' },
          { id: 'v5', title: 'Verlegt ins Haus B: Moving Band', start: '2099-12-03 20:00' },
          { id: 'v6', title: 'Cancelled – Gone Too', start: '2099-12-04 20:00' },
          { id: 'v7', title: 'Postponed: Later Too', start: '2099-12-05 20:00' },
          { id: 'v8', title: 'Band X (moved to the big hall)', start: '2099-12-06 20:00' },
          { id: 'v9', title: 'Die Absage-Band', start: '2099-12-07 20:00' }, // no explicit wording
        ]),
      );

      expect((await statuses()).map(({ title, lifecycle_status, review_status }) => [title, lifecycle_status, review_status])).toEqual([
        ['ABGESAGT: Gone Band', 'cancelled', 'accepted'],
        ['Later Band – verschoben', 'postponed', 'accepted'],
        ['Verlegt ins Haus B: Moving Band', 'moved', 'accepted'],
        ['Cancelled – Gone Too', 'cancelled', 'accepted'],
        ['Postponed: Later Too', 'postponed', 'accepted'],
        ['Band X (moved to the big hall)', 'moved', 'accepted'],
        ['Die Absage-Band', 'scheduled', 'accepted'],
      ]);

      await nextDay([]); // a cancelled Concert that later vanishes stays cancelled, without review
      await nextDay([{ id: 'v9', title: 'Die Absage-Band', start: '2099-12-07 20:00' }]);
      expect((await statuses())[0]).toEqual({ title: 'ABGESAGT: Gone Band', lifecycle_status: 'cancelled', review_status: 'accepted', review_reasons: [] });
    });

    const flags = () =>
      db.selectFrom('concert').select(['title', 'open_stage', 'lineup_tba', 'review_status', 'review_reasons']).orderBy('local_date').execute();

    it('flags an Open Stage for review', async () => {
      await loadRegistry(db, withShop);
      await run(
        serveSources([
          { id: 'v1', title: 'Open Mic Night', start: '2099-12-01 20:00' },
          { id: 'v2', title: 'Jazz Jam Session', start: '2099-12-02 20:00', artists: ['House Trio'] }, // a host band, still open
          { id: 'v3', title: 'Offene Bühne', start: '2099-12-03 20:00' },
          { id: 'v4', title: 'Pearl Jam Tribute', start: '2099-12-04 20:00' },
        ]),
      );

      expect(await flags()).toEqual([
        { title: 'Open Mic Night', open_stage: true, lineup_tba: false, review_status: 'needs_review', review_reasons: ['Open Stage'] },
        { title: 'Jazz Jam Session', open_stage: true, lineup_tba: false, review_status: 'needs_review', review_reasons: ['Open Stage'] },
        { title: 'Offene Bühne', open_stage: true, lineup_tba: false, review_status: 'needs_review', review_reasons: ['Open Stage'] },
        { title: 'Pearl Jam Tribute', open_stage: false, lineup_tba: false, review_status: 'accepted', review_reasons: [] },
      ]);
    });

    it('keeps a Lineup TBA Concert normal, and gives it the Artists of later Listings', async () => {
      await loadRegistry(db, withShop);
      await run(
        serveSources([
          { id: 'v1', title: 'The Testers + Support', start: '2099-12-01 20:00', artists: ['The Testers', 'TBA'] },
          { id: 'v2', title: 'Winter Night – Line-up folgt', start: '2099-12-02 20:00' },
        ]),
      );
      expect(await flags()).toEqual([
        { title: 'The Testers + Support', open_stage: false, lineup_tba: true, review_status: 'accepted', review_reasons: [] },
        { title: 'Winter Night – Line-up folgt', open_stage: false, lineup_tba: true, review_status: 'accepted', review_reasons: [] },
      ]);

      await nextDay([
        { id: 'v1', title: 'The Testers + Support', start: '2099-12-01 20:00', artists: ['The Testers', 'Opener'] },
        { id: 'v2', title: 'Winter Night', start: '2099-12-02 20:00', artists: ['Late Band'] },
      ]);
      expect((await flags()).map((c) => c.lineup_tba)).toEqual([false, false]);
      const lineups = await db
        .selectFrom('concert')
        .innerJoin('concert_artist', 'concert_artist.concert_id', 'concert.id')
        .innerJoin('artist', 'artist.id', 'concert_artist.artist_id')
        .select(['concert.title', 'artist.name'])
        .orderBy(['concert.local_date', 'artist.name'])
        .execute();
      expect(lineups.map((r) => `${r.title}: ${r.name}`)).toEqual([
        'The Testers + Support: Opener',
        'The Testers + Support: The Testers', // no Artist "TBA"
        'Winter Night: Late Band',
      ]);
    });

    it('gives a Concert at the Unlisted Venue its own spot, and sends it to review', async () => {
      const sessionsUrl = 'https://sessions.test/api';
      const fields = { sourceKey: 'id', title: 'title', startAt: 'start', placeDescription: 'spot', latitude: 'geo.lat', longitude: 'geo.lon' };
      const city = registry.cities[0]!;
      await loadRegistry(db, {
        cities: [
          {
            ...city,
            venues: [],
            unlistedSources: [{ slug: 'street-sessions', format: 'json_api', url: sessionsUrl, sourceRank: 'city_listing', language: 'de', licenceClass: 'open', config: { fields } }],
          },
        ],
      });
      const item = { id: 'u1', title: 'Buskers in the Park', start: '2099-06-01 18:00', spot: 'Alaunpark, by the playground', geo: { lat: '51.0688', lon: 13.7612 } }; // a coordinate as text or number
      await run(serve({ [sessionsUrl]: () => Response.json([item]) }).fetcher);

      expect(
        await db
          .selectFrom('concert')
          .innerJoin('venue', 'venue.id', 'concert.venue_id')
          .select(['venue.slug as venue', 'place_description', 'concert.latitude', 'concert.longitude', 'concert.review_status', 'review_reasons'])
          .execute(),
      ).toEqual([
        {
          venue: 'dresden-unlisted',
          place_description: 'Alaunpark, by the playground',
          latitude: 51.0688,
          longitude: 13.7612,
          review_status: 'needs_review',
          review_reasons: ['at the Unlisted Venue', "single shaky Listing: not the Venue's own Source"],
        },
      ]);
    });
  });

  describe('review workflow', () => {
    const reviews = () =>
      db.selectFrom('concert').select(['title', 'review_status', 'review_reasons']).orderBy('local_date').execute();
    const decide = (title: string, review_decision: 'accepted' | 'rejected') =>
      db.updateTable('concert').set({ review_decision }).where('title', '=', title).execute();

    it("keeps the founder's Review Status decisions when the pipeline re-runs", async () => {
      await loadRegistry(db, withShop);
      const a = { id: 'v1', title: 'The Testers', start: '2099-12-12 20:00' };
      const b = { id: 'v2', title: 'Other Band', start: '2099-12-13 20:00' };
      const shopOnly = { id: 's3', title: 'Shop Only', start: '2099-12-14 20:00' };
      await run(serveSources([a, b], [shopOnly]));
      await decide('The Testers', 'rejected'); // the pipeline accepted it
      await decide('Shop Only', 'accepted'); // the pipeline wanted a review

      await nextDay([b], [shopOnly]); // The Testers dropped: the pipeline would want a review again
      expect(await reviews()).toEqual([
        { title: 'The Testers', review_status: 'rejected', review_reasons: ['missing from the latest Fetch of a Source that listed it'] },
        { title: 'Other Band', review_status: 'accepted', review_reasons: [] },
        { title: 'Shop Only', review_status: 'accepted', review_reasons: ["single shaky Listing: not the Venue's own Source"] },
      ]);

      await nextDay([a], [shopOnly]); // undecided Concerts still follow the pipeline: Other Band dropped
      expect((await reviews()).map((c) => c.review_status)).toEqual(['rejected', 'needs_review', 'accepted']);
    });

    const sessionsUrl = 'https://sessions.test/api';
    const parkUrl = 'https://park-guide.test/api';
    const spotSource = (slug: string, url: string, sourceRank: 'city_listing' | 'aggregator') =>
      ({
        slug,
        format: 'json_api',
        url,
        sourceRank,
        language: 'de',
        licenceClass: 'open',
        config: { fields: { sourceKey: 'id', title: 'title', startAt: 'start', placeDescription: 'spot', latitude: 'lat', longitude: 'lon' } },
      }) as const;
    const withSpots: Registry = {
      cities: [{ ...registry.cities[0]!, venues: [], unlistedSources: [spotSource('street-sessions', sessionsUrl, 'city_listing'), spotSource('park-guide', parkUrl, 'aggregator')] }],
    };
    interface Spot {
      id: string;
      title: string;
      start: string;
      spot: string;
      lat?: number;
      lon?: number;
    }
    const runSpots = (sessions: Spot[], parkGuide: Spot[] = []) =>
      run(serve({ [sessionsUrl]: () => Response.json(sessions), [parkUrl]: () => Response.json(parkGuide) }).fetcher);
    const candidates = () =>
      db.selectFrom('review_venue_candidates').select(['name', 'review_status', 'sources', 'concerts', 'venue']).execute();
    const concertVenues = () =>
      db
        .selectFrom('concert')
        .innerJoin('venue', 'venue.id', 'concert.venue_id')
        .select(['title', 'venue.slug as venue', 'review_reasons'])
        .orderBy('local_date')
        .execute();
    const shaky = "single shaky Listing: not the Venue's own Source";

    it('records the spots Sources report as Venue Candidates, and adds one that several Sources back as a Venue', async () => {
      await loadRegistry(db, withSpots);
      const park = { spot: 'Alaunpark', lat: 51.0688, lon: 13.7612 };
      await runSpots(
        [
          { id: 's1', title: 'Buskers', start: '2099-06-01 18:00', ...park },
          { id: 's2', title: 'Riverside Songs', start: '2099-06-02 18:00', spot: 'Elbwiesen' },
        ],
        [{ id: 'p1', title: 'Drum Circle', start: '2099-06-03 18:00', spot: ' alaunPARK ' }], // the same spot, spelt differently
      );

      expect(await candidates()).toEqual([
        { name: 'Elbwiesen', review_status: 'needs_review', sources: ['street-sessions'], concerts: 1, venue: null },
        { name: 'Alaunpark', review_status: 'accepted', sources: ['park-guide', 'street-sessions'], concerts: 2, venue: 'alaunpark' },
      ]);
      expect(await concertVenues()).toEqual([
        { title: 'Buskers', venue: 'alaunpark', review_reasons: [shaky] },
        { title: 'Riverside Songs', venue: 'dresden-unlisted', review_reasons: ['at the Unlisted Venue', shaky] },
        { title: 'Drum Circle', venue: 'alaunpark', review_reasons: [shaky] },
      ]);
      // The new Venue's facts come from the highest-ranked Source that reported the spot (ADR 0005).
      expect(
        await db
          .selectFrom('venue')
          .innerJoin('source', 'source.id', 'venue.source_id')
          .select(['venue.name', 'venue.latitude', 'venue.longitude', 'venue.review_status', 'source.slug as source', 'venue.licence_class'])
          .execute(),
      ).toEqual([{ name: 'Alaunpark', latitude: 51.0688, longitude: 13.7612, review_status: 'accepted', source: 'street-sessions', licence_class: 'open' }]);
    });

    it('keeps different spots on the same evening apart, and leaves a spot without coordinates to the founder', async () => {
      await loadRegistry(db, withSpots);
      await runSpots(
        [{ id: 's1', title: 'Buskers', start: '2099-06-01 18:00', spot: 'Innenstadt' }],
        [
          { id: 'p1', title: 'Buskers', start: '2099-06-01 18:00', spot: 'Alaunpark' },
          { id: 'p2', title: 'Street Choir', start: '2099-06-02 18:00', spot: 'Innenstadt' },
        ],
      );

      expect(await candidates()).toEqual([
        { name: 'Alaunpark', review_status: 'needs_review', sources: ['park-guide'], concerts: 1, venue: null },
        { name: 'Innenstadt', review_status: 'needs_review', sources: ['park-guide', 'street-sessions'], concerts: 2, venue: null }, // vague, so no Venue yet
      ]);
    });

    it('promotes a recurring spot to a Venue once the founder accepts it, with its Concerts, past and future', async () => {
      await loadRegistry(db, withSpots);
      const week = (n: number, start: string): Spot => ({ id: `w${n}`, title: 'Riverside Songs', start, spot: 'Elbwiesen' });
      await runSpots([week(1, '2026-06-02 18:00'), week(2, '2099-06-09 18:00')]);
      expect(await db.selectFrom('review_concerts').select(['title', 'venue', 'review_reasons', 'listings']).where('local_date', '=', '2099-06-09').execute()).toEqual([
        {
          title: 'Riverside Songs',
          venue: 'Dresden (Unlisted Venue)',
          review_reasons: ['at the Unlisted Venue', shaky],
          listings: [
            expect.objectContaining({ source: 'street-sessions', extraction_status: 'ok', title: 'Riverside Songs', place_description: 'Elbwiesen' }),
          ],
        },
      ]);

      await db.updateTable('venue_candidate').set({ review_decision: 'accepted', name: 'Elbwiesen Bühne' }).execute();
      await aDayPasses();
      await runSpots([week(2, '2099-06-09 18:00'), week(3, '2099-06-16 18:00')]);

      expect(await concertVenues()).toEqual([
        { title: 'Riverside Songs', venue: 'elbwiesen-buhne', review_reasons: [shaky] }, // over, but moved too
        { title: 'Riverside Songs', venue: 'elbwiesen-buhne', review_reasons: [shaky] },
        { title: 'Riverside Songs', venue: 'elbwiesen-buhne', review_reasons: [shaky] }, // a new week lands there directly
      ]);
      expect(await candidates()).toEqual([
        { name: 'Elbwiesen Bühne', review_status: 'accepted', sources: ['street-sessions'], concerts: 3, venue: 'elbwiesen-buhne' },
      ]);
    });
  });
});

describe('LLM extractor and is-music', () => {
  const pageUrl = 'https://page-venue.test/programm';
  const withPage: Registry = {
    cities: [
      {
        ...registry.cities[0]!,
        venues: [
          ...registry.cities[0]!.venues,
          {
            slug: 'page-venue',
            name: 'Page Venue',
            sources: [{ slug: 'page-venue-html', format: 'html_llm', url: pageUrl, sourceRank: 'venue', language: 'de', licenceClass: 'open' }],
          },
        ],
      },
    ],
  };
  const pageListings = [
    { title: 'The Testers', date: '2026-12-12', startTime: '21:00', artists: ['The Testers'], isMusic: true },
    { title: 'Flohmarkt im Hof', date: '2026-12-13', artists: [], isMusic: false },
  ];
  // The iCal feed lists a town event too.
  const withTour: Route = () => new Response(ics.replace('Late Night Jam', 'Stadtführung Neustadt'));
  const servePage = (feed: Route = withTour) => serve({ [feedUrl]: feed, [pageUrl]: () => new Response('<p>Programm</p>') }).fetcher;

  const musicListings = () =>
    db.selectFrom('listing').select(['title', 'is_music']).where('extraction_status', '!=', 'failed').orderBy('title').execute();

  it('keeps town events out of Concerts, whether the LLM extractor or a deterministic reader found them', async () => {
    await loadRegistry(db, withPage);
    const summary = await runPipeline({ db, fetcher: servePage(), model: llm(pageListings), hostDelayMs: 0 });

    expect(await musicListings()).toEqual([
      { title: 'Flohmarkt im Hof', is_music: false },
      { title: 'Stadtführung Neustadt', is_music: false },
      { title: 'The Testers', is_music: true },
      { title: 'The Testers', is_music: true },
    ]);
    expect((await concerts()).map((c) => [c.title, c.venue])).toEqual([
      ['The Testers', 'example-venue'],
      ['The Testers', 'page-venue'],
    ]);
    expect(summary.llmCostUsd).toBeCloseTo(2 * llmCallCost); // one extraction, one classification of the feed's Listings
  });

  it('keeps Listings out of Concerts until they are classified, retrying on the next run', async () => {
    await loadRegistry(db, registry);
    const down = new MockLanguageModelV4({ doGenerate: async () => { throw new Error('provider down'); } });
    const first = await runPipeline({ db, fetcher: serve({ [feedUrl]: withTour }).fetcher, model: down, hostDelayMs: 0 });

    expect(first.listings).toEqual({ created: 2, failed: 1, unclassified: 2, unparsedTimeText: 0 });
    expect(await concerts()).toEqual([]);

    await aDayPasses();
    const second = await runPipeline({ db, fetcher: serve({ [feedUrl]: withTour }).fetcher, model: llm(), hostDelayMs: 0 });

    expect(second.sources.unchanged).toBe(1); // nothing re-extracted: the stored Listings are classified
    expect(second.listings.unclassified).toBe(0);
    expect((await concerts()).map((c) => c.title)).toEqual(['The Testers']);
  });
});

const llmCallCost = 0.0005;

/**
 * AI SDK mock model answering whichever question the call's output schema asks: a page holds `pageListings`,
 * a Listing is music unless its title names a town event, and the same-Concert judge answers `judgement` (given the
 * pair it is asked about), or fails without one. Each call costs `llmCallCost`, reported as OpenRouter does.
 */
function llm(pageListings: unknown[] = [], judgement?: Judgement | ((pair: { a: ConcertToJudge['listings']; b: ConcertToJudge['listings'] }) => Judgement)) {
  return new MockLanguageModelV4({
    doGenerate: async ({ prompt, responseFormat }) => {
      const schema = JSON.stringify(responseFormat);
      const question = prompt.findLast((m) => m.role === 'user')!.content.find((p) => p.type === 'text')!;
      if (schema.includes('"verdict"') && !judgement) throw new Error('no judgement in this test');
      const answer = schema.includes('"listings"')
        ? { listings: pageListings }
        : schema.includes('"verdict"')
          ? typeof judgement === 'function' ? judgement(JSON.parse(question.text)) : judgement
          : { verdicts: (JSON.parse(question.text) as { n: number; title: string }[]).map((l) => ({ n: l.n, isMusic: !/Stadtführung|Flohmarkt/.test(l.title) })) };
      return {
        content: [{ type: 'text', text: JSON.stringify(answer) }],
        finishReason: { unified: 'stop', raw: 'stop' },
        usage: { inputTokens: { total: 100, noCache: 100, cacheRead: 0, cacheWrite: 0 }, outputTokens: { total: 20, text: 20, reasoning: 0 } },
        providerMetadata: { openrouter: { usage: { cost: llmCallCost } } },
        warnings: [],
      };
    },
  });
}
