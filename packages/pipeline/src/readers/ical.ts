import ical from 'node-ical';
import type { Reader } from '../pipeline.ts';

const text = (v: unknown) => (typeof v === 'string' ? v : (v as { val?: string } | undefined)?.val);

// shortcut: all-day (date-only) and recurring events are read as plain instants, revisit with reader golden tests (#4).
export const readIcal: Reader = (body) =>
  Object.values(ical.sync.parseICS(body))
    .filter((c) => c?.type === 'VEVENT')
    .map((e) => ({
      sourceKey: e.uid,
      title: text(e.summary),
      startAt: e.start,
      // node-ical sets end = start when DTEND is missing; a zero-length Concert means "no end known"
      endAt: e.end && e.start && e.end.getTime() !== e.start.getTime() ? e.end : undefined,
      sourceUrl: text(e.url),
      description: text(e.description),
    }));
