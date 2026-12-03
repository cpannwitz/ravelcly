import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { readListings } from '../pipeline.ts';
import { readJsonLd } from './jsonld.ts';

// Times without an offset belong to the Venue's time zone, not the machine's.
process.env.TZ = 'America/Los_Angeles';

const fixture = (name: string) => readFileSync(new URL(`fixtures/${name}`, import.meta.url), 'utf8');
const empty = { artists: [], ticketOffers: [], sourceTags: [] };

it('reads schema.org Events from JSON-LD into Listings', async () => {
  const listings = await readListings(readJsonLd, {
    body: fixture('venue-jsonld.html'),
    fetchedAt: new Date('2026-11-20T06:00:00Z'),
    timeZone: 'Europe/Berlin',
  });

  expect(listings).toEqual([
    {
      status: 'ok',
      facts: {
        ...empty,
        sourceKey: 'https://venue.test/gigs/1#event',
        title: 'The Testers',
        startAt: new Date('2026-12-12T19:00:00Z'),
        endAt: new Date('2026-12-12T22:00:00Z'),
        doorsAt: new Date('2026-12-12T18:00:00Z'), // a time-only doorTime is on the start's day
        sourceUrl: 'https://venue.test/gigs/1',
        posterUrl: 'https://venue.test/posters/1.jpg',
        description: 'Indie rock from Leipzig.',
        artists: [
          { name: 'The Testers', links: ['https://thetesters.test/', 'https://musicbrainz.org/artist/f1b3a1e6-5c3a-4b5e-9d1a-2a3b4c5d6e7f'] },
          { name: 'Support Act', links: [] },
        ],
        ticketOffers: [
          { seller: 'tixforgigs', url: 'https://tickets.test/1', price: 15.5, currency: 'EUR', availability: 'available' },
          { url: 'https://tickets.test/1-door', availability: 'sold_out' },
        ],
      },
    },
    // Two Events share a page URL, so their start tells them apart.
    {
      status: 'ok',
      facts: {
        ...empty,
        sourceKey: 'https://venue.test/#2026-12-13T20:00',
        title: 'Floating Folk',
        startAt: new Date('2026-12-13T19:00:00Z'), // 20:00 in Dresden
        sourceUrl: 'https://venue.test/',
        posterUrl: 'https://venue.test/posters/2.png',
      },
    },
    {
      status: 'ok',
      facts: {
        ...empty,
        sourceKey: 'https://venue.test/#2026-11-26T19:00+1:00',
        title: 'Lenient Dates',
        startAt: new Date('2026-11-26T18:00:00Z'),
        sourceUrl: 'https://venue.test/',
      },
    },
    { status: 'ok', facts: { ...empty, sourceKey: 'Day Only#2026-12-4', title: 'Day Only', localDate: '2026-12-04' } },
    { status: 'failed', sourceKey: '#2026-12-5', error: expect.stringContaining('title') },
  ]);
});

const read = (event: object) =>
  readListings(readJsonLd, {
    body: `<script type="application/ld+json">${JSON.stringify({ '@type': 'MusicEvent', startDate: '2026-12-04', ...event })}</script>`,
    fetchedAt: new Date('2026-11-20T06:00:00Z'),
    timeZone: 'Europe/Berlin',
  });

it('keeps a linkless Offer with a price, such as the Abendkasse, as a door sale; skips one with neither', async () => {
  const [listing] = await read({
    name: 'Box Office',
    offers: [
      { url: 'https://venue.test/gigs/1/', price: '20.00', priceCurrency: 'EUR' },
      { name: 'Abendkasse', price: '25.00', priceCurrency: 'EUR' },
      { name: 'Sold at the Venue' },
    ],
  });
  expect(listing).toEqual({
    status: 'ok',
    facts: {
      ...empty,
      sourceKey: 'Box Office#2026-12-04',
      title: 'Box Office',
      localDate: '2026-12-04',
      ticketOffers: [
        { url: 'https://venue.test/gigs/1/', price: 20, currency: 'EUR' },
        { price: 25, currency: 'EUR', availability: 'at_door_only' },
      ],
    },
  });
});

it('reads a currency symbol as its ISO code', async () => {
  const [listing] = await read({
    name: 'Bärenzwinger',
    offers: [
      { url: 'https://venue.test/t/1', price: '8', priceCurrency: '€' },
      { url: 'https://venue.test/t/2', price: '10', priceCurrency: ' eur ' },
    ],
  });
  expect(listing).toMatchObject({
    status: 'ok',
    facts: {
      ticketOffers: [
        { url: 'https://venue.test/t/1', price: 8, currency: 'EUR' },
        { url: 'https://venue.test/t/2', price: 10, currency: 'EUR' },
      ],
    },
  });
});

it('decodes HTML entities in names and descriptions', async () => {
  const [listing] = await read({
    name: '5. S&auml;chsischer Sludge-Kongress &ndash; <3 Fest',
    description: 'Rock &amp; Roll',
    performer: { name: 'Buzz Kull &amp; Future Faces' },
    offers: { url: 'https://venue.test/t', seller: { name: 'Tix &amp; Gigs' } },
  });
  expect(listing).toMatchObject({
    status: 'ok',
    facts: {
      title: '5. Sächsischer Sludge-Kongress – <3 Fest',
      description: 'Rock & Roll',
      artists: [{ name: 'Buzz Kull & Future Faces' }],
      ticketOffers: [{ seller: 'Tix & Gigs' }],
    },
  });
});
