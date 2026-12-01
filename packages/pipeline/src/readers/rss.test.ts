import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { readListings } from '../pipeline.ts';
import { readRss } from './rss.ts';

const fixture = (name: string) => readFileSync(new URL(`fixtures/${name}`, import.meta.url), 'utf8');
const input = (body: string) => ({ body, fetchedAt: new Date('2026-12-01T06:00:00Z'), timeZone: 'Europe/Berlin' });
const empty = { artists: [], ticketOffers: [], sourceTags: [] };

it('reads an RSS Fetch into Listings, taking the event start from pubDate', async () => {
  expect(await readListings(readRss, input(fixture('venue.rss')))).toEqual([
    {
      status: 'ok',
      facts: {
        ...empty,
        sourceKey: 'gig-1',
        title: 'The Testers',
        startAt: new Date('2026-12-12T19:00:00Z'),
        sourceUrl: 'https://venue.test/gigs/1',
        posterUrl: 'https://venue.test/posters/1.jpg',
        description: 'Indie rock from Leipzig.',
        sourceTags: [
          { value: 'Indie', field: 'category', kind: 'category' },
          { value: 'Konzert', field: 'category', kind: 'category' },
        ],
      },
    },
    {
      status: 'ok',
      facts: {
        ...empty,
        sourceKey: 'https://venue.test/gigs/2', // no guid: the link is the key
        title: 'Floating Folk',
        startAt: new Date('2026-12-13T19:00:00Z'),
        sourceUrl: 'https://venue.test/gigs/2',
        posterUrl: 'https://venue.test/posters/2.png',
        description: '<p>Folk <b>night</b>.</p>',
      },
    },
    { status: 'failed', sourceKey: 'gig-3', error: expect.stringContaining('startAt') },
  ]);
});

it('reads an Atom Fetch into Listings, taking the event start from published', async () => {
  expect(await readListings(readRss, input(fixture('venue.atom')))).toEqual([
    {
      status: 'ok',
      facts: {
        ...empty,
        sourceKey: 'tag:venue.test,2026:gig-4',
        title: 'Atom Jazz',
        startAt: new Date('2026-12-14T19:00:00Z'),
        sourceUrl: 'https://venue.test/gigs/4',
        posterUrl: 'https://venue.test/posters/4.webp',
        description: 'Jazz trio.',
        sourceTags: [{ value: 'Jazz', field: 'category', kind: 'category' }],
      },
    },
  ]);
});

it('turns a Fetch that is not a feed into one failed Listing', async () => {
  expect(await readListings(readRss, input('<html>Programm</html>'))).toEqual([
    { status: 'failed', error: expect.stringContaining('feed format') },
  ]);
});
