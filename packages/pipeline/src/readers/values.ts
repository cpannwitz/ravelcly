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
