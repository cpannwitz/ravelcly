import { expect, it } from 'vitest';
import { validateListing } from './index.ts';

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
