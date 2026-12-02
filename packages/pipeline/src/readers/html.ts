import * as cheerio from 'cheerio';
import { z } from 'zod';
import type { Reader } from '../pipeline.ts';
import { freeTextTimes, parseVenueTime } from './values.ts';

const regex = z.string().transform((s, ctx) => {
  try {
    return new RegExp(s);
  } catch {
    ctx.addIssue({ code: 'custom', message: 'not a valid regex' });
    return z.NEVER;
  }
});
/** A CSS selector within one item, optionally `@attr` for an attribute instead of the text; '' is the item itself. */
const selector = z.string();
const HtmlConfig = z.object({
  items: selector.min(1), // one element per Listing
  fields: z.object({
    title: selector,
    startAt: selector, // its text is read with `date`
    sourceUrl: selector.optional(),
    posterUrl: selector.optional(),
    description: selector.optional(),
    artists: selector.optional(), // every match is one Artist
    ticketUrl: selector.optional(),
    timeText: selector.optional(), // text with start and doors times written by hand, read with `freeTextTimes`; every match counts
  }),
  // Named groups day, month and optional year, hour, minute, e.g. "Sa 12.12.2026 20:00". No year: the nearest such day.
  date: regex,
  tags: z.record(selector, z.string()).default({}), // selector → the Source's label kind
});

// A page that shows a login, paywall or CAPTCHA instead of its programme: say so rather than read nothing (issue #11).
const LOGIN_OR_CAPTCHA = 'input[type=password], .g-recaptcha, .h-captcha, .cf-turnstile, #challenge-form';

// A thin scraper for a Venue without a feed: reads the one page fetched as its Source, never follows links.
// shortcut: no end time, and numeric months only; add them when a Venue's page needs them.
// shortcut: a free-text start after midnight (doors 23:00, start 00:30) lands on the listed day; move it once a Venue writes one.
// shortcut: links resolve against the Source URL, not a redirect target; register the page's final URL.
export const readHtml: Reader = ({ body, url, fetchedAt, timeZone, config }) => {
  const parsed = HtmlConfig.safeParse(config);
  if (!parsed.success) throw new Error(`invalid HTML config: ${z.prettifyError(parsed.error)}`);
  const { items, fields: f, date, tags } = parsed.data;

  const $ = cheerio.load(body);
  if (!$(items).length && $(LOGIN_OR_CAPTCHA).length) throw new Error('the page is a login or CAPTCHA page');
  $('br').replaceWith(' '); // "Einlass: 19 Uhr<br>Beginn: 20 Uhr" reads as two lines, not "UhrBeginn"

  const pick = (item: cheerio.Cheerio<any>, spec: string) => {
    const at = spec.lastIndexOf('@'); // a selector may contain '@' itself, e.g. [href*="@"]
    const [sel, attr] = at < 0 ? [spec, undefined] : [spec.slice(0, at), spec.slice(at + 1)];
    return (sel ? item.find(sel) : item)
      .toArray()
      .map((el) => (attr ? $(el).attr(attr) : $(el).text())?.replace(/\s+/g, ' ').trim())
      .filter((v): v is string => !!v);
  };
  const start = (text = ''): { at?: Date; date?: string; day?: string } => {
    const parts = text.match(date)?.groups;
    if (!parts?.day || !parts.month) return {};
    const monthDay = `${parts.month.padStart(2, '0')}-${parts.day.padStart(2, '0')}`;
    // No year: the one that puts the date nearest the Fetch, so "08.01." seen in December is next January.
    const thisYear = fetchedAt.getUTCFullYear();
    const nearest = [thisYear - 1, thisYear, thisYear + 1].sort(
      (a, b) => Math.abs(Date.parse(`${a}-${monthDay}`) - fetchedAt.getTime()) - Math.abs(Date.parse(`${b}-${monthDay}`) - fetchedAt.getTime()),
    )[0];
    const day = `${parts.year ? parts.year.padStart(4, '20') : nearest}-${monthDay}`; // "26" is 2026
    return { ...parseVenueTime(`${day}${parts.hour ? `T${parts.hour}:${parts.minute ?? '00'}` : ''}`, timeZone), day };
  };

  const listings = $(items)
    .toArray()
    .map((el) => {
      const item = $(el);
      const first = (spec?: string) => (spec === undefined ? undefined : pick(item, spec)[0]);
      // Links on the page are relative to it; only web links count (not mailto: or javascript:).
      const link = (spec?: string) => {
        const value = first(spec);
        const href = value ? URL.parse(value, url)?.href : undefined;
        return href?.startsWith('http') ? href : undefined;
      };
      const ticketUrl = link(f.ticketUrl);
      const startTime = start(first(f.startAt));
      const times = f.timeText === undefined ? {} : freeTextTimes(pick(item, f.timeText).join(' '));
      const onDay = (time?: string) => (time && startTime.day ? parseVenueTime(`${startTime.day}T${time}`, timeZone).at : undefined);
      const startAt = startTime.at ?? onDay(times.start);
      return {
        // The key keeps to the start field's value, so a time added to the free text later doesn't change it.
        keyStart: startTime.date ?? startTime.at?.toISOString(),
        title: first(f.title),
        startAt,
        localDate: startAt ? undefined : startTime.date,
        doorsAt: onDay(times.doors),
        ...(times.unparsed && { unparsedTimeText: true }),
        sourceUrl: link(f.sourceUrl),
        posterUrl: link(f.posterUrl),
        description: first(f.description),
        artists: f.artists ? pick(item, f.artists).map((name) => ({ name })) : [],
        ticketOffers: ticketUrl ? [{ url: ticketUrl }] : [],
        sourceTags: Object.entries(tags).flatMap(([field, kind]) => pick(item, field).map((value) => ({ value, field, kind }))),
      };
    });

  // A Listing is keyed by its link; one without, or sharing it with another on the page, adds its start.
  // shortcut: a key changes when a shared link becomes unique or a linkless Listing moves, as in jsonld.ts; same-Concert matching merges them.
  const urls = listings.map((l) => l.sourceUrl);
  return listings.map(({ keyStart, ...l }) => {
    const shared = !l.sourceUrl || urls.indexOf(l.sourceUrl) !== urls.lastIndexOf(l.sourceUrl);
    return { ...l, sourceKey: shared ? `${l.sourceUrl ?? l.title ?? ''}#${keyStart ?? ''}` : l.sourceUrl };
  });
};
