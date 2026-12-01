import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { readListings } from '../pipeline.ts';
import { readIcal } from './ical.ts';

// Readers must not depend on the machine's time zone: floating and all-day values belong to the Venue's.
// Los Angeles changes to winter time a week after Dresden, so a DST mix-up shows as an hour off.
process.env.TZ = 'America/Los_Angeles';

const fixture = (name: string) => readFileSync(new URL(`fixtures/${name}`, import.meta.url), 'utf8');
const empty = { artists: [], ticketOffers: [], sourceTags: [] };
const jam = (day: string) => ({
  status: 'ok',
  facts: {
    ...empty,
    sourceKey: `jam@venue.test#2026-12-${day}T19:00:00.000Z`,
    title: 'Thursday Jam',
    startAt: new Date(`2026-12-${day}T19:00:00Z`),
    endAt: new Date(`2026-12-${day}T22:00:00Z`),
  },
});

it('reads an iCal Fetch into Listings with their Extraction Status', async () => {
  const listings = await readListings(readIcal, {
    body: fixture('venue.ics'),
    fetchedAt: new Date('2026-12-01T06:00:00Z'),
    timeZone: 'Europe/Berlin',
  });

  expect(listings).toEqual([
    {
      status: 'ok',
      facts: {
        ...empty,
        sourceKey: 'full@venue.test',
        title: 'The Testers',
        startAt: new Date('2026-12-12T19:00:00Z'),
        endAt: new Date('2026-12-12T22:00:00Z'),
        sourceUrl: 'https://venue.test/gigs/1',
        posterUrl: 'https://venue.test/posters/1.jpg',
        description: 'Indie rock from Leipzig.',
        sourceTags: [
          { value: 'Indie', field: 'CATEGORIES', kind: 'category' },
          { value: 'Rock', field: 'CATEGORIES', kind: 'category' },
          { value: 'Konzert', field: 'CATEGORIES', kind: 'category' },
        ],
      },
    },
    {
      status: 'ok',
      facts: { ...empty, sourceKey: 'utc@venue.test', title: 'Late Night Jam', startAt: new Date('2026-12-12T23:30:00Z') },
    },
    {
      status: 'ok',
      facts: {
        ...empty,
        sourceKey: 'floating@venue.test',
        title: 'Floating Folk',
        startAt: new Date('2026-12-13T19:00:00Z'), // 20:00 in Dresden
        posterUrl: 'https://venue.test/posters/2.png',
      },
    },
    {
      status: 'ok',
      facts: { ...empty, sourceKey: 'allday@venue.test', title: 'Winter Day Festival', localDate: '2026-12-19' },
    },
    // One Listing per occurrence from the Fetch on: past ones and the EXDATE are skipped.
    jam('03'),
    jam('10'),
    jam('24'),
    // Floating times recur at the same Dresden wall-clock time across the DST change; only the 7th is still ahead.
    {
      status: 'ok',
      facts: {
        ...empty,
        sourceKey: 'folk@venue.test#2026-12-04T19:00:00.000Z',
        title: 'Friday Folk',
        startAt: new Date('2026-12-04T19:00:00Z'),
      },
    },
    {
      status: 'partial',
      facts: { ...empty, sourceKey: 'partial@venue.test', title: 'Bad Link Band', startAt: new Date('2026-12-21T19:00:00Z') },
      error: expect.stringContaining('sourceUrl'),
    },
    { status: 'failed', sourceKey: 'broken@venue.test', error: expect.stringContaining('title') },
  ]);
});
