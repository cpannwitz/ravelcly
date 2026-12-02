/** Source values as a list, whether they come as one value, a list or nothing. */
export const list = (v: unknown): any[] => (v == null ? [] : Array.isArray(v) ? v : [v]);
/** A Source value as text; numbers count, other types don't. */
export const str = (v: unknown) => (typeof v === 'string' ? v : typeof v === 'number' ? String(v) : undefined);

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

// A clock time after its label: "Einlass: 19:00 Uhr", "Beginn 21 Uhr", "um 18", "Start: 20.00". Never a date like "14.12.".
const clock = String.raw`\s*:?\s*(\d{1,2})(?:[:.](\d{2}))?\b(?!\.\d)`;
// A bare "um" only before a clock time ("um 18 Uhr", "um 20:00"), not in prose like "um 20 Jahre".
const START = new RegExp(String.raw`(?:\bBeginn|\bStart|\bum(?=\s+\d{1,2}(?:[:.]\d\d|\s*Uhr)))${clock}`, 'i');
const DOORS = new RegExp(String.raw`\b(?:Einlass|Doors)${clock}`, 'i');
const TIME_LIKE = /\d:\d\d|\d\s*Uhr\b/i;

/**
 * Start and doors times (`HH:MM`) as a Venue writes them by hand in German (issue #47). `unparsed`: the text looks like
 * it holds a time but none could be read, so the run summary shows when the wording drifts.
 */
export function freeTextTimes(text: string): { start?: string; doors?: string; unparsed?: true } {
  const read = (label: RegExp) => {
    const [, hour, minute = '00'] = text.match(label) ?? [];
    return hour && +hour < 24 && +minute < 60 ? `${hour.padStart(2, '0')}:${minute}` : undefined;
  };
  const start = read(START);
  const doors = read(DOORS);
  if (!start && !doors) return TIME_LIKE.test(text) ? { unparsed: true } : {};
  return { ...(start && { start }), ...(doors && { doors }) };
}
