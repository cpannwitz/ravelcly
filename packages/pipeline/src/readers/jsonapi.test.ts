import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { readListings } from '../pipeline.ts';
import { readJsonApi } from './jsonapi.ts';

// Times without an offset belong to the Venue's time zone, not the machine's.
process.env.TZ = 'America/Los_Angeles';

const fixture = (name: string) => readFileSync(new URL(`fixtures/${name}`, import.meta.url), 'utf8');
const empty = { artists: [], ticketOffers: [], sourceTags: [] };
const read = (config: unknown, body = fixture('venue-api.json')) =>
  readListings(readJsonApi, { body, fetchedAt: new Date('2026-12-01T06:00:00Z'), timeZone: 'Europe/Berlin', config });

// Shaped like The Events Calendar's REST API (wp-json/tribe/events/v1/events), plus a performers list it lacks.
const tribeConfig = {
  items: 'events',
  fields: {
    sourceKey: 'id',
    title: 'title',
    startAt: 'start_date',
    endAt: 'end_date',
    sourceUrl: 'url',
    posterUrl: 'image.url',
    description: 'description',
    artists: 'performers[].name',
    ticketUrl: 'website',
  },
  tags: { 'categories[].name': 'category', 'tags[].name': 'tag' },
};

it('reads a JSON API Fetch into Listings as its Source configures', async () => {
  expect(await read(tribeConfig)).toEqual([
    {
      status: 'ok',
      facts: {
        ...empty,
        sourceKey: '101',
        title: 'The Testers',
        startAt: new Date('2026-12-12T19:00:00Z'), // 20:00 in Dresden
        endAt: new Date('2026-12-12T22:00:00Z'),
        sourceUrl: 'https://venue.test/event/the-testers/',
        posterUrl: 'https://venue.test/posters/1.jpg',
        description: 'Indie rock from Leipzig.',
        artists: [
          { name: 'The Testers', links: [] },
          { name: 'Support Act', links: [] },
        ],
        ticketOffers: [{ url: 'https://tickets.test/101' }],
        sourceTags: [
          { value: 'Konzert', field: 'categories[].name', kind: 'category' },
          { value: 'Indie', field: 'categories[].name', kind: 'category' },
          { value: 'Tour 2026', field: 'tags[].name', kind: 'tag' },
        ],
      },
    },
    { status: 'ok', facts: { ...empty, sourceKey: '102', title: 'Day Only', localDate: '2026-12-19' } },
    { status: 'failed', sourceKey: '103', error: expect.stringContaining('title') },
  ]);
});

it('reads a top-level list when no items path is configured', async () => {
  const body = JSON.stringify([{ key: 'a', name: 'Top Level', date: '2026-12-12T20:00:00+01:00' }]);
  expect(await read({ fields: { sourceKey: 'key', title: 'name', startAt: 'date' } }, body)).toEqual([
    { status: 'ok', facts: { ...empty, sourceKey: 'a', title: 'Top Level', startAt: new Date('2026-12-12T19:00:00Z') } },
  ]);
});

it('reads titles, descriptions and Artist names as plain text', async () => {
  // As The Events Calendar sends them: entities in titles, HTML in descriptions.
  const body = JSON.stringify({
    events: [
      {
        id: 7,
        title: 'Konzert &#8222;Fear O´ She&#8220; &amp; Friends',
        description: '<p>Irish Folk &amp; mehr.</p>\n<p>Eintritt <strong>frei</strong><br />Spende erbeten</p>',
        start_date: '2026-12-12 20:00:00',
        performers: [{ name: 'Fear O´ She &#038; Band' }],
      },
    ],
  });
  expect(await read(tribeConfig, body)).toMatchObject([
    {
      status: 'ok',
      facts: {
        title: 'Konzert „Fear O´ She“ & Friends',
        description: 'Irish Folk & mehr.\nEintritt frei\nSpende erbeten',
        artists: [{ name: 'Fear O´ She & Band' }],
      },
    },
  ]);
});

it('fails the Fetch when its Source has no usable config', async () => {
  expect(await read(undefined)).toEqual([{ status: 'failed', error: expect.stringContaining('JSON API config') }]);
});
