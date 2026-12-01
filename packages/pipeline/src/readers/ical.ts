import ical, { type DateWithTimeZone, type VEvent } from 'node-ical';
import type { Reader } from '../pipeline.ts';

const text = (v: unknown) => (typeof v === 'string' ? v : (v as { val?: string } | undefined)?.val);
const DAY_MS = 24 * 3600 * 1000;

/**
 * node-ical reads floating and all-day values as wall-clock times in the machine's time zone; they belong to the
 * Venue's. Returns an instant, or just the local date for an all-day value. `days` moves the wall clock by whole days.
 */
function venueTime(d: DateWithTimeZone | undefined, timeZone: string, days = 0): { at?: Date; date?: string } {
  if (!d) return {};
  const wall = new Temporal.PlainDateTime(d.getFullYear(), d.getMonth() + 1, d.getDate(), d.getHours(), d.getMinutes(), d.getSeconds()).add({ days });
  if (d.dateOnly) return { date: wall.toPlainDate().toString() };
  if (d.tz) return { at: new Date(d.getTime()) };
  return { at: new Date(wall.toZonedDateTime(timeZone).epochMilliseconds) };
}
const stamp = (t: { at?: Date; date?: string }) => t.date ?? t.at!.toISOString();

const poster = (e: VEvent) => {
  const attach = [(e as { attach?: unknown }).attach].flat() as { params?: { FMTTYPE?: string } }[];
  return text((e as { image?: unknown }).image) ?? text(attach.find((a) => a?.params?.FMTTYPE?.startsWith('image/')));
};

// iCal has no fields for Artists, doors or Ticket Offers, so this reader leaves them empty.
// shortcut: an all-day event keeps only its first day, so a multi-day festival loses its end; add an end date when one turns up (#6).
export const readIcal: Reader = ({ body, fetchedAt, timeZone }) =>
  Object.values(ical.sync.parseICS(body))
    .filter((c): c is VEvent => c?.type === 'VEVENT')
    .flatMap((e) => {
      if (!e.rrule) return [{ event: e, start: venueTime(e.start, timeZone), end: venueTime(e.end, timeZone), key: e.uid }];

      // One Listing per occurrence, from the day before the Fetch on for a year; a weekly night is a new Concert each week.
      const from = new Date(fetchedAt.getTime() - DAY_MS);
      return ical.expandRecurringEvent(e, { from, to: new Date(fetchedAt.getTime() + 365 * DAY_MS) }).map((i) => {
        // node-ical steps floating times in fixed UTC offsets, so their wall clock drifts across a DST change:
        // step the series' own wall clock by whole days instead.
        const floating = !i.isOverride && !e.start.tz && !e.start.dateOnly;
        const days = floating ? Math.round((i.start.getTime() - e.start.getTime()) / DAY_MS) : 0;
        const start = floating ? venueTime(e.start, timeZone, days) : venueTime(i.start, timeZone);
        const end = floating ? venueTime(e.end, timeZone, days) : venueTime(i.end, timeZone);
        // A moved occurrence keeps the key of the slot it replaces (RECURRENCE-ID).
        const slot = i.isOverride && i.event.recurrenceid ? venueTime(i.event.recurrenceid, timeZone) : start;
        return { event: i.event, start, end, key: `${e.uid}#${stamp(slot)}` };
      });
    })
    .map(({ event, start, end, key }) => ({
      sourceKey: key,
      title: text(event.summary),
      startAt: start.at,
      localDate: start.date,
      // node-ical sets end = start when DTEND is missing; a zero-length Concert means "no end known"
      endAt: end.at && start.at && end.at.getTime() !== start.at.getTime() ? end.at : undefined,
      sourceUrl: text(event.url),
      posterUrl: poster(event),
      description: text(event.description),
      sourceTags: (event.categories ?? []).map((value) => ({ value, field: 'CATEGORIES', kind: 'category' })),
    }));
