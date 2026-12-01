import ical, { type DateWithTimeZone, type VEvent } from 'node-ical';
import type { Reader } from '../pipeline.ts';

const text = (v: unknown) => (typeof v === 'string' ? v : (v as { val?: string } | undefined)?.val);
const YEAR_MS = 365 * 24 * 3600 * 1000;

/**
 * node-ical reads floating and all-day values as wall-clock times in the machine's time zone;
 * they belong to the Venue's. Returns an instant, or just the local date for an all-day value.
 */
function when(d: DateWithTimeZone | undefined, timeZone: string): { at?: Date; date?: string } {
  if (!d) return {};
  const wall = new Temporal.PlainDateTime(d.getFullYear(), d.getMonth() + 1, d.getDate(), d.getHours(), d.getMinutes(), d.getSeconds());
  if (d.dateOnly) return { date: wall.toPlainDate().toString() };
  return { at: d.tz ? new Date(d.getTime()) : new Date(wall.toZonedDateTime(timeZone).epochMilliseconds) };
}

const poster = (e: VEvent) => {
  const attach = [(e as { attach?: unknown }).attach].flat() as { params?: { FMTTYPE?: string } }[];
  return text((e as { image?: unknown }).image) ?? text(attach.find((a) => a?.params?.FMTTYPE?.startsWith('image/')));
};

// iCal has no fields for Artists, doors or Ticket Offers, so this reader leaves them empty.
// shortcut: an all-day event keeps only its first day, so a multi-day festival loses its end; add an end date when one turns up (#6).
export const readIcal: Reader = ({ body, fetchedAt, timeZone }) => {
  const stamp = (d: DateWithTimeZone) => {
    const w = when(d, timeZone);
    return w.date ?? w.at!.toISOString();
  };
  return Object.values(ical.sync.parseICS(body))
    .filter((c): c is VEvent => c?.type === 'VEVENT')
    .flatMap((e) => {
      // One Listing per occurrence, from the Fetch on for a year; a weekly night is a new Concert each week.
      // A moved occurrence keeps the key of the slot it replaces (RECURRENCE-ID).
      const occurrences = e.rrule
        ? ical.expandRecurringEvent(e, { from: fetchedAt, to: new Date(fetchedAt.getTime() + YEAR_MS) }).map((i) => ({
            event: i.event,
            start: i.start,
            end: i.end,
            key: `${e.uid}#${stamp(i.event.recurrenceid ?? i.start)}`,
          }))
        : [{ event: e, start: e.start, end: e.end, key: e.uid }];

      return occurrences.map(({ event, start, end, key }) => {
        const s = when(start, timeZone);
        const endAt = when(end, timeZone).at;
        return {
          sourceKey: key,
          title: text(event.summary),
          startAt: s.at,
          localDate: s.date,
          // node-ical sets end = start when DTEND is missing; a zero-length Concert means "no end known"
          endAt: endAt && s.at && endAt.getTime() !== s.at.getTime() ? endAt : undefined,
          sourceUrl: text(event.url),
          posterUrl: poster(event),
          description: text(event.description),
          sourceTags: (event.categories ?? []).map((value) => ({ value, field: 'CATEGORIES', kind: 'category' })),
        };
      });
    });
};
