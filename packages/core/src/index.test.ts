import { expect, it } from 'vitest';
import { resolveConcert, validateListing } from './index.ts';

it('drops only the invalid items of a list and marks the Listing partial', () => {
  const good = { seller: 'Box office', url: 'https://venue.test/tickets', price: 15.5, currency: 'EUR', availability: 'available' };
  const result = validateListing({
    sourceKey: 'k',
    title: 'The Testers',
    localDate: '2026-12-12',
    ticketOffers: [good, { url: 'https://shop.test/t', price: 12 }], // a price without its currency
    artists: [{ name: 'The Testers', links: ['https://thetesters.bandcamp.com/', 'not a url'] }], // the Artist stays
  });

  expect(result).toEqual({
    status: 'partial',
    facts: {
      sourceKey: 'k',
      title: 'The Testers',
      localDate: '2026-12-12',
      ticketOffers: [good],
      artists: [{ name: 'The Testers', links: ['https://thetesters.bandcamp.com/'] }],
      sourceTags: [],
    },
    error: expect.stringContaining('currency'),
  });
});

it('keeps a Ticket Offer with a price but no link, and drops one with neither', () => {
  const door = { price: 25, currency: 'EUR', availability: 'at_door_only' };
  const result = validateListing({ sourceKey: 'k', title: 'The Testers', localDate: '2026-12-12', ticketOffers: [door, {}] });

  expect(result).toMatchObject({ status: 'partial', facts: { ticketOffers: [door] }, error: expect.stringContaining('link or a price') });
});

it("keeps one linkless door price per Concert, the highest-ranked Source's", () => {
  const listing = (sourceId: string, sourceRank: string, price: number) => ({
    sourceId, sourceRank, licenceClass: 'open', fetchedAt: new Date(), extractionStatus: 'ok', title: 'The Testers', localDate: '2026-12-12',
    startAt: null, endAt: null, doorsAt: null, sourceUrl: null, placeDescription: null, latitude: null, longitude: null, artists: [], dropped: false,
    ticketOffers: [{ url: `https://${sourceId}.test/t`, price, currency: 'EUR' }, { price, currency: 'EUR', availability: 'at_door_only' as const }],
  });
  const { ticketOffers } = resolveConcert([listing('shop', 'ticket_shop', 30), listing('venue', 'venue', 25)], { unclearMatch: false, unlistedVenue: false });

  expect(ticketOffers.map(({ url, price, sourceId }) => ({ url, price, sourceId }))).toEqual([
    { url: 'https://venue.test/t', price: 25, sourceId: 'venue' },
    { url: undefined, price: 25, sourceId: 'venue' },
    { url: 'https://shop.test/t', price: 30, sourceId: 'shop' },
  ]);
});

it('takes a doors time in place of a missing start time (issue #47)', () => {
  const listing = (doorsAt: Date | null) => ({
    sourceId: 'venue', sourceRank: 'venue', licenceClass: 'open', fetchedAt: new Date(), extractionStatus: 'ok', title: 'The Testers', localDate: '2026-12-18',
    startAt: null, endAt: null, doorsAt, sourceUrl: null, placeDescription: null, latitude: null, longitude: null, artists: [], ticketOffers: [], dropped: false,
  });
  const review = (doorsAt: Date | null) => resolveConcert([listing(doorsAt)], { unclearMatch: false, unlistedVenue: false }).reviewReasons;

  expect(review(new Date('2026-12-18T18:00:00Z'))).toEqual([]);
  expect(review(null)).toEqual(['single shaky Listing: no start time']);
});
