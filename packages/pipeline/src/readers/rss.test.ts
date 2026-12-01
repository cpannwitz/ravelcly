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

const rss = (items: string) => `<?xml version="1.0"?><rss version="2.0"><channel><title>t</title><link>https://venue.test/</link><description>d</description>${items}</channel></rss>`;

it('reads a pubDate without a zone in the Venue time zone, not the machine one', async () => {
  const body = rss(`
    <item><guid>winter</guid><title>Winter</title><pubDate>Sat, 12 Dec 2026 20:00:00</pubDate></item>
    <item><guid>summer</guid><title>Summer</title><pubDate>Fri, 03 Jul 2026 20:00</pubDate></item>
    <item><guid>day</guid><title>Day</title><pubDate>Sat, 12 Dec 2026</pubDate></item>`);
  const listings = await readListings(readRss, { ...input(body), timeZone: 'America/New_York' });
  expect(listings.map((l) => l.status === 'ok' && [l.facts.startAt, l.facts.localDate])).toEqual([
    [new Date('2026-12-13T01:00:00Z'), undefined],
    [new Date('2026-07-04T00:00:00Z'), undefined],
    [undefined, '2026-12-12'], // no time: just the Venue's local date
  ]);
});

it('takes the start from the title when the Source config says the pubDate is the posting date', async () => {
  const body = rss(`
    <item><guid>dated</guid><title>2026-12-05, Sa : Wicked Night</title><pubDate>Mon, 30 Nov 2026 10:44:59 +0000</pubDate></item>
    <item><guid>timed</guid><title>2026-12-26 21:00, Sa : Late Show</title><pubDate>Sun, 15 Nov 2026 16:03:05 +0000</pubDate></item>
    <item><guid>undated</guid><title>Wicked Night</title><pubDate>Mon, 30 Nov 2026 10:44:59 +0000</pubDate></item>`);
  const config = { titleDate: '^(\\d{4}-\\d{1,2}-\\d{1,2}(?: \\d{1,2}:\\d{2})?), \\S+ : ' };
  expect(await readListings(readRss, { ...input(body), config })).toEqual([
    { status: 'ok', facts: expect.objectContaining({ sourceKey: 'dated', title: 'Wicked Night', localDate: '2026-12-05', startAt: undefined }) },
    { status: 'ok', facts: expect.objectContaining({ title: 'Late Show', startAt: new Date('2026-12-26T20:00:00Z') }) },
    { status: 'failed', sourceKey: 'undated', error: expect.stringContaining('startAt') }, // never the posting date
  ]);
});

it('fails the Fetch when its Source config is unusable', async () => {
  expect(await readListings(readRss, { ...input(rss('')), config: { titleDate: '(' } })).toEqual([
    { status: 'failed', error: expect.stringContaining('RSS config') },
  ]);
});
