import * as cheerio from 'cheerio';

/** Source values as a list, whether they come as one value, a list or nothing. */
export const list = (v: unknown): any[] => (v == null ? [] : Array.isArray(v) ? v : [v]);
/** A Source value as text; numbers count, other types don't. */
export const str = (v: unknown) => (typeof v === 'string' ? v : typeof v === 'number' ? String(v) : undefined);
/** Text from a value that holds HTML: tags stripped, entities decoded, one line per paragraph or break. */
export const htmlText = (v: unknown) => {
  const s = str(v);
  if (s === undefined) return undefined;
  const $ = cheerio.load(s);
  $('br, p, div, li, h1, h2, h3, h4, h5, h6').after('\n');
  return $.root().text().replace(/[^\S\n]+/g, ' ').replace(/ *\n\s*/g, '\n').trim();
};

// Lenient: Venue sites write "2026-12-4" or "2026-11-26T19:00+1:00" (docs/research/dresden-concert-sources.md).
const DATE_TIME = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T ](\d{1,2}):(\d{2})(?::(\d{2}))?(?:\.\d+)?\s*(?:(Z)|([+-])(\d{1,2}):?(\d{2})?)?)?$/i;

/**
 * A date-time string as a Source writes it: an instant, or just the local date when no time is given.
 * A time without an offset is a wall-clock time in the Venue's time zone. Anything unreadable gives neither.
 */
export function parseVenueTime(value: unknown, timeZone: string): { at?: Date; date?: string } {
  const m = typeof value === 'string' ? value.trim().match(DATE_TIME) : null;
  if (!m) return {};
  const [, year, month, day, hour, minute, second = '0', utc, sign, offsetHours, offsetMinutes = '00'] = m;
  const reject = { overflow: 'reject' } as const;
  try {
    const date = { year: +year!, month: +month!, day: +day! };
    if (hour === undefined) return { date: Temporal.PlainDate.from(date, reject).toString() };
    const wall = Temporal.PlainDateTime.from({ ...date, hour: +hour, minute: +minute!, second: +second }, reject);
    const zone = utc ? 'UTC' : sign ? `${sign}${offsetHours!.padStart(2, '0')}:${offsetMinutes}` : timeZone;
    return { at: new Date(wall.toZonedDateTime(zone).epochMilliseconds) };
  } catch {
    return {}; // e.g. 2026-02-30
  }
}

// A clock time after its label: "Einlass: 19:00 Uhr", "Beginn ab 21 Uhr", "Einlass um 19", "Start: 20.00".
// Never a date: "VVK-Start: 1.12." and "14.12.2026" are not times.
const CLOCK = String.raw`\s*:?\s*(?:(?:um|ab|gegen)\s+)?(?!\d{1,2}\.\d{1,2}\.)(\d{1,2})(?:[:.](\d{2}))?\b(?!\.\d)`;
// A bare "um" only before a clock time ("um 18 Uhr", "um 20:00"), not in prose like "um 20 Jahre", nor after a doors label.
const START = new RegExp(String.raw`(?:\bBeginn|\bStart|\b(?<!(?:Einlass|Doors)\s*:?\s*)um(?=\s+\d{1,2}(?:[:.]\d\d|\s*Uhr)))${CLOCK}`, 'i');
const DOORS = new RegExp(String.raw`\b(?:Einlass|Doors)${CLOCK}`, 'i');
const TIME_LIKE = /\d:\d\d|\d\s*Uhr\b/gi;

/**
 * Start and doors times (`HH:MM`) as a Venue writes them by hand in German (issue #47). `unparsed`: the text holds more
 * time-like bits than were read, e.g. "Show 20 Uhr", so the run summary shows when the wording drifts.
 */
export function freeTextTimes(text: string): { start?: string; doors?: string; unparsed?: true } {
  const read = (label: RegExp) => {
    const [, hour, minute = '00'] = text.match(label) ?? [];
    return hour && +hour < 24 && +minute < 60 ? `${hour.padStart(2, '0')}:${minute}` : undefined;
  };
  const start = read(START);
  const doors = read(DOORS);
  const unparsed = (text.match(TIME_LIKE)?.length ?? 0) > [start, doors].filter(Boolean).length;
  return { ...(start && { start }), ...(doors && { doors }), ...(unparsed && { unparsed }) };
}
