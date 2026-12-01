import { parseFeed } from 'feedsmith';
import { z } from 'zod';
import type { Reader } from '../pipeline.ts';
import { parseVenueTime } from './values.ts';

// RFC 822 requires a zone and a time, but some feeds leave them out: then it's a wall-clock time at the Venue,
// or just its local date. Read as GMT, a zoneless value keeps its wall clock for parseVenueTime to place.
const rfc822 = (v: string | undefined, timeZone: string): { at?: Date; date?: string } => {
  const s = v?.trim() ?? '';
  const hasTime = /\d:\d\d/.test(s);
  const zoneless = !hasTime || /\d:\d\d(:\d\d)?$/.test(s);
  const d = new Date(zoneless ? `${s} ${hasTime ? '' : '00:00 '}GMT` : s);
  if (!s || Number.isNaN(d.getTime())) return {};
  return zoneless ? parseVenueTime(d.toISOString().slice(0, hasTime ? -1 : 10), timeZone) : { at: d };
};

const RssConfig = z.object({
  // For a Source whose pubDate is the posting date: a regex whose first group is the event start (a date, or a date
  // and wall-clock time at the Venue). The whole match is cut from the title.
  titleDate: z
    .string()
    .transform((s, ctx) => {
      try {
        return new RegExp(s);
      } catch {
        ctx.addIssue({ code: 'custom', message: 'not a valid regex' });
        return z.NEVER;
      }
    })
    .optional(),
});

const tags = (values: (string | undefined)[] = []) =>
  values.flatMap((value) => (value ? [{ value, field: 'category', kind: 'category' }] : []));
const isImage = (type?: string) => type?.startsWith('image/');

// Feeds have no fields for Artists, doors, end or Ticket Offers, so this reader leaves them empty.
// The event start is pubDate (RSS) or published (Atom), as venue event feeds like The Events Calendar's use it;
// a Source that dates its items by posting configures `titleDate` (docs/research/dresden-concert-sources.md).
// shortcut: a Source that dates by posting and has no date in its titles still gets the posting date; route it to the
// LLM extractor (#12) when one turns up.
export const readRss: Reader = ({ body, timeZone, config }) => {
  const parsed = RssConfig.safeParse(config ?? {});
  if (!parsed.success) throw new Error(`invalid RSS config: ${z.prettifyError(parsed.error)}`);
  const { titleDate } = parsed.data;
  const dated = (title: string | undefined, feedStart: { at?: Date; date?: string }) => {
    if (!titleDate) return { title, startAt: feedStart.at, localDate: feedStart.date };
    const m = title?.match(titleDate);
    if (!title || !m) return { title }; // never the posting date
    const { at, date } = parseVenueTime(m[1], timeZone);
    return { title: title.replace(titleDate, '').trim(), startAt: at, localDate: date };
  };

  const { format, feed } = parseFeed(body);
  if (format === 'atom') {
    return (feed.entries ?? []).map((e) => {
      const link = (rel: string) => e.links?.find((l) => (l.rel ?? 'alternate') === rel && (rel !== 'enclosure' || isImage(l.type)))?.href;
      return {
        sourceKey: e.id,
        ...dated(e.title?.value, parseVenueTime(e.published, timeZone)), // RFC 3339
        sourceUrl: link('alternate'),
        posterUrl: link('enclosure'),
        description: e.summary?.value ?? e.content?.value,
        sourceTags: tags(e.categories?.map((c) => c.term)),
      };
    });
  }
  // shortcut: no Venue publishes a JSON Feed yet (docs/research/dresden-concert-sources.md); map its items when one does.
  if (format === 'json') throw new Error('JSON Feed is not supported yet');
  return (feed.items ?? []).map((i) => ({
    sourceKey: ('guid' in i ? i.guid?.value : undefined) ?? i.link,
    ...dated(i.title, rfc822('pubDate' in i ? i.pubDate : undefined, timeZone)),
    sourceUrl: i.link,
    posterUrl:
      ('enclosures' in i ? i.enclosures?.find((x) => isImage(x.type))?.url : undefined) ??
      i.media?.contents?.find((x) => x.medium === 'image' || isImage(x.type))?.url,
    description: i.description ?? i.content?.encoded,
    sourceTags: tags('categories' in i ? i.categories?.map((c) => c.name) : []),
  }));
};
