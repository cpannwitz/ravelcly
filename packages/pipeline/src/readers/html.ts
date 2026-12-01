import * as cheerio from 'cheerio';
import { z } from 'zod';
import type { Reader } from '../pipeline.ts';
import { parseVenueTime } from './values.ts';

const regex = z.string().transform((s, ctx) => {
  try {
    return new RegExp(s);
  } catch {
    ctx.addIssue({ code: 'custom', message: 'not a valid regex' });
    return z.NEVER;
  }
});
/** A CSS selector within one event, optionally `@attr` for an attribute instead of the text; '' is the event itself. */
const selector = z.string();
const HtmlConfig = z.object({
  items: selector.min(1), // one element per event
  fields: z.object({
    title: selector,
    startAt: selector, // its text is read with `date`
    sourceKey: selector.optional(), // default: sourceUrl, plus the start when the link isn't unique on the page
    sourceUrl: selector.optional(),
    posterUrl: selector.optional(),
    description: selector.optional(),
    artists: selector.optional(), // every match is one Artist
    ticketUrl: selector.optional(),
  }),
  // Named groups day, month and optional year, hour, minute, e.g. "Sa 12.12.2026 20:00". No year: the next such day.
  date: regex,
  tags: z.record(selector, z.string()).default({}), // selector → the Source's label kind
});

// A login, paywall or CAPTCHA page has nothing we may read: never extract from one (issue #11).
const WALL = 'input[type=password], .g-recaptcha, .h-captcha, .cf-turnstile, #challenge-form';
const DAY_MS = 24 * 3600 * 1000;

// A thin scraper for a Venue without a feed: reads the one page fetched as its Source, never follows links.
// shortcut: no end or doors time, and numeric months only; add them when a Venue's page needs them.
export const readHtml: Reader = ({ body, url, fetchedAt, timeZone, config }) => {
  const parsed = HtmlConfig.safeParse(config);
  if (!parsed.success) throw new Error(`invalid HTML config: ${z.prettifyError(parsed.error)}`);
  const { items, fields: f, date, tags } = parsed.data;

  const $ = cheerio.load(body);
  if ($(WALL).length) throw new Error('the page is a login or CAPTCHA page');

  const pick = (item: cheerio.Cheerio<any>, spec: string) => {
    const [sel, attr] = spec.split('@') as [string, string | undefined];
    return (sel ? item.find(sel) : item).toArray().map((el) => {
      const v = (attr ? $(el).attr(attr) : $(el).text())?.replace(/\s+/g, ' ').trim();
      return v && attr && url ? URL.parse(v, url)?.href ?? v : v; // links on the page are relative to it
    }).filter((v): v is string => !!v);
  };
  const start = (text = '') => {
    const g = text.match(date)?.groups;
    if (!g?.day || !g.month) return {};
    const md = `${g.month.padStart(2, '0')}-${g.day.padStart(2, '0')}`;
    // No year: this year's date, unless it's already past (a day's grace for a late-night run), then next year's.
    const year = g.year ?? String(fetchedAt.getUTCFullYear() + (`${fetchedAt.getUTCFullYear()}-${md}` < new Date(fetchedAt.getTime() - DAY_MS).toISOString().slice(0, 10) ? 1 : 0));
    return parseVenueTime(`${year}-${md}${g.hour ? `T${g.hour}:${g.minute ?? '00'}` : ''}`, timeZone);
  };

  const events = $(items)
    .toArray()
    .map((el) => {
      const item = $(el);
      const one = (spec?: string) => (spec === undefined ? undefined : pick(item, spec)[0]);
      const ticketUrl = one(f.ticketUrl);
      const s = start(one(f.startAt));
      return {
        sourceKey: one(f.sourceKey),
        title: one(f.title),
        startAt: s.at,
        localDate: s.date,
        sourceUrl: one(f.sourceUrl),
        posterUrl: one(f.posterUrl),
        description: one(f.description),
        artists: f.artists ? pick(item, f.artists).map((name) => ({ name })) : [],
        ticketOffers: ticketUrl ? [{ url: ticketUrl }] : [],
        sourceTags: Object.entries(tags).flatMap(([field, kind]) => pick(item, field).map((value) => ({ value, field, kind }))),
      };
    });

  const urls = events.map((e) => e.sourceUrl);
  return events.map((e) => {
    if (e.sourceKey) return e;
    const shared = !e.sourceUrl || urls.indexOf(e.sourceUrl) !== urls.lastIndexOf(e.sourceUrl);
    return { ...e, sourceKey: shared ? `${e.sourceUrl ?? e.title ?? ''}#${e.localDate ?? e.startAt?.toISOString() ?? ''}` : e.sourceUrl };
  });
};
