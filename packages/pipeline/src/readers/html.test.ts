import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { readListings } from '../pipeline.ts';
import { readHtml } from './html.ts';

// Times on the page belong to the Venue's time zone, not the machine's.
process.env.TZ = 'America/Los_Angeles';

const fixture = (name: string) => readFileSync(new URL(`fixtures/${name}`, import.meta.url), 'utf8');
const empty = { artists: [], ticketOffers: [], sourceTags: [] };
const read = (config: unknown, body = fixture('venue-programme.html')) =>
  readListings(readHtml, {
    body,
    url: 'https://venue.test/programm.html',
    fetchedAt: new Date('2026-12-01T06:00:00Z'),
    timeZone: 'Europe/Berlin',
    config,
  });

const config = {
  items: 'li.event',
  fields: {
    title: 'h2',
    startAt: '', // the whole item: date and time sit in separate elements
    sourceUrl: 'h2 a@href',
    posterUrl: 'img@src',
    description: '.teaser',
    artists: '.lineup li',
    ticketUrl: 'a.tickets@href',
  },
  date: String.raw`(?<day>\d{1,2})\.(?<month>\d{1,2})\.(?<year>\d{4})?\s*(?:(?<hour>\d{1,2}):(?<minute>\d{2}))?`,
  tags: { '.genre': 'category' },
};

it('reads a Venue page into Listings by its Source’s selectors', async () => {
  expect(await read(config)).toEqual([
    {
      status: 'ok',
      facts: {
        ...empty,
        sourceKey: 'https://venue.test/programm/the-testers.html',
        title: 'The Testers',
        startAt: new Date('2026-12-12T19:00:00Z'), // 20:00 in Dresden
        sourceUrl: 'https://venue.test/programm/the-testers.html',
        posterUrl: 'https://venue.test/media/testers.jpg',
        description: 'Indie rock from Leipzig.',
        artists: [
          { name: 'The Testers', links: [] },
          { name: 'Support Act', links: [] },
        ],
        ticketOffers: [{ url: 'https://tickets.test/1' }],
        sourceTags: [
          { value: 'Indie', field: '.genre', kind: 'category' },
          { value: 'Rock', field: '.genre', kind: 'category' },
        ],
      },
    },
    {
      status: 'ok',
      facts: {
        ...empty,
        sourceKey: 'https://venue.test/programm/new-year-folk.html',
        title: 'New Year Folk',
        startAt: new Date('2027-01-08T18:30:00Z'),
        sourceUrl: 'https://venue.test/programm/new-year-folk.html',
      },
    },
    // Two events share a link, so their start tells them apart.
    {
      status: 'ok',
      facts: {
        ...empty,
        sourceKey: 'https://venue.test/programm/festival.html#2026-12-13',
        title: 'Winter Festival',
        localDate: '2026-12-13',
        sourceUrl: 'https://venue.test/programm/festival.html',
      },
    },
    {
      status: 'ok',
      facts: {
        ...empty,
        sourceKey: 'https://venue.test/programm/festival.html#2026-12-14',
        title: 'Winter Festival',
        localDate: '2026-12-14',
        sourceUrl: 'https://venue.test/programm/festival.html',
      },
    },
    { status: 'failed', sourceKey: 'Date Unknown#', error: expect.stringContaining('startAt') },
  ]);
});

it('reads nothing from a login or CAPTCHA page', async () => {
  for (const body of ['<form><input type="password"></form>', '<div class="g-recaptcha"></div>', '<div class="cf-turnstile"></div>']) {
    expect(await read(config, body)).toEqual([{ status: 'failed', error: expect.stringContaining('login or CAPTCHA') }]);
  }
});

it('fails the Fetch when its Source has no usable config', async () => {
  expect(await read({ items: 'li', fields: { title: 'h2' } })).toEqual([{ status: 'failed', error: expect.stringContaining('HTML config') }]);
});
