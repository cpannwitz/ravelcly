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
    // Two Listings share a link, so their start tells them apart.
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

it('gives a date without a year the year nearest the Fetch', async () => {
  const body = '<p class="i"><b>Last Week</b> 24.11. 21:00</p><p class="i"><b>Next Month</b> 05.01.</p><p class="i"><b>Short Year</b> 06.12.26</p>';
  const yearless = { items: '.i', fields: { title: 'b', startAt: '' }, date: String.raw`(?<day>\d{1,2})\.(?<month>\d{1,2})\.(?<year>\d{2,4})?\s*(?:(?<hour>\d{1,2}):(?<minute>\d{2}))?` };
  const listings = await read(yearless, body);
  expect(listings.map((l) => (l.status === 'ok' ? (l.facts.localDate ?? l.facts.startAt) : l))).toEqual([
    new Date('2026-11-24T20:00:00Z'), // past, not next November
    '2027-01-05',
    '2026-12-06',
  ]);
});

it('reads start and doors times from free text, however the Venue words them', async () => {
  const ostpolLike = {
    items: '.programme li',
    fields: { title: '.title', startAt: 'time@datetime', timeText: 'p.text' },
    date: String.raw`(?<year>\d{4})-(?<month>\d{2})-(?<day>\d{2})`,
  };
  const at = (title: string, day: string, times: { doorsAt?: string; startAt?: string; localDate?: string; unparsedTimeText?: true }) => ({
    status: 'ok',
    facts: {
      ...empty,
      sourceKey: `${title}#${day}`, // the day only, so a time added later keeps the key
      title,
      ...times,
      ...(times.doorsAt && { doorsAt: new Date(times.doorsAt) }),
      ...(times.startAt && { startAt: new Date(times.startAt) }),
    },
  });
  // Dresden is UTC+1 in December.
  expect(await read(ostpolLike, fixture('venue-free-text-times.html'))).toEqual([
    at('Labels With Colons', '2026-12-04', { doorsAt: '2026-12-04T19:00:00Z', startAt: '2026-12-04T20:00:00Z' }),
    at('Times In One Line', '2026-12-05', { doorsAt: '2026-12-05T18:00:00Z', startAt: '2026-12-05T19:00:00Z' }),
    at('No Colon After Einlass', '2026-12-06', { doorsAt: '2026-12-06T18:00:00Z', startAt: '2026-12-06T19:00:00Z' }),
    at('No Uhr', '2026-12-11', { doorsAt: '2026-12-11T18:00:00Z', startAt: '2026-12-11T19:00:00Z' }),
    at('Wann Um', '2026-12-14', { startAt: '2026-12-14T17:00:00Z' }),
    at('Doors Only', '2026-12-18', { localDate: '2026-12-18', doorsAt: '2026-12-18T18:00:00Z' }),
    at('No Time', '2026-12-19', { localDate: '2026-12-19' }),
    // "1.12." is a date, not a time; "um" after Einlass belongs to the doors
    at('Um After Labels', '2026-12-21', { doorsAt: '2026-12-21T18:00:00Z', startAt: '2026-12-21T19:30:00Z' }),
    at('One Time Unread', '2026-12-22', { localDate: '2026-12-22', doorsAt: '2026-12-22T18:00:00Z', unparsedTimeText: true }), // "Show 20 Uhr"
    at('Unread Time', '2026-12-20', { localDate: '2026-12-20', unparsedTimeText: true }), // counted in the run summary
  ]);
});

it('keeps only web links, and reads other attributes as they are', async () => {
  const body = '<p class="i"><b>Odd Links</b><time datetime="2026-12-12">Sat</time><a href="mailto:box@venue.test">Tickets</a></p>';
  const odd = { items: '.i', fields: { title: 'b', startAt: 'time@datetime', ticketUrl: 'a@href' }, date: String.raw`(?<year>\d{4})-(?<month>\d{2})-(?<day>\d{2})` };
  expect(await read(odd, body)).toEqual([
    { status: 'ok', facts: { ...empty, sourceKey: 'Odd Links#2026-12-12', title: 'Odd Links', localDate: '2026-12-12' } },
  ]);
});

it('says so when a login or CAPTCHA page shows instead of the programme', async () => {
  for (const body of ['<form><input type="password"></form>', '<div class="g-recaptcha"></div>', '<div class="cf-turnstile"></div>']) {
    expect(await read(config, body)).toEqual([{ status: 'failed', error: expect.stringContaining('login or CAPTCHA') }]);
  }
});

it('fails the Fetch when its Source has no usable config', async () => {
  expect(await read({ items: 'li', fields: { title: 'h2' } })).toEqual([{ status: 'failed', error: expect.stringContaining('HTML config') }]);
});
