import { z } from 'zod';
import type { Reader } from '../pipeline.ts';
import { htmlText, list, parseVenueTime, str } from './values.ts';

const path = z.string();
/**
 * Where a JSON API puts each fact, as dotted paths into one item; `[]` steps into every element of a list,
 * e.g. "performers[].name". `items` is the path to the item list ('' for the body itself).
 */
const JsonApiConfig = z.object({
  items: path.default(''),
  fields: z.object({
    sourceKey: path,
    title: path,
    startAt: path, // with an offset, or a wall-clock time in the Venue's time zone, or just a date
    endAt: path.optional(),
    doorsAt: path.optional(),
    sourceUrl: path.optional(),
    posterUrl: path.optional(),
    description: path.optional(),
    artists: path.optional(), // to Artist names
    ticketUrl: path.optional(),
    placeDescription: path.optional(), // the spot, for a Source of the Unlisted Venue
    latitude: path.optional(),
    longitude: path.optional(),
  }),
  tags: z.record(path, z.string()).default({}), // path → the Source's label kind, e.g. { "categories[].name": "category" }
});

const num = (v: unknown) => (typeof v === 'string' && v.trim() ? Number(v) : v); // APIs often send "51.06"

function get(v: unknown, at: string | undefined): unknown {
  if (at === undefined) return undefined;
  let cur: any = v;
  let fanned = false;
  for (const segment of at.split('.')) {
    const key = segment.replace(/\[\]$/, '');
    const step = (o: any) => (key ? o?.[key] : o);
    cur = fanned ? cur.map(step) : step(cur);
    if (segment.endsWith('[]')) [cur, fanned] = [(fanned ? cur : [cur]).flatMap(list), true];
  }
  return cur;
}

// Only for documented APIs, or ones the Venue agreed to (docs/legal/venue-websites.md, "Forbidden").
// shortcut: one page only; a paginated API gets its page size in the Source URL (e.g. ?per_page=100) until one outgrows it.
export const readJsonApi: Reader = ({ body, timeZone, config }) => {
  const parsed = JsonApiConfig.safeParse(config);
  if (!parsed.success) throw new Error(`invalid JSON API config: ${z.prettifyError(parsed.error)}`);
  const { items, fields: f, tags } = parsed.data;

  return list(get(JSON.parse(body), items)).map((item) => {
    const text = (p?: string) => str(get(item, p));
    const start = parseVenueTime(get(item, f.startAt), timeZone);
    const ticketUrl = text(f.ticketUrl);
    return {
      sourceKey: text(f.sourceKey),
      // WordPress APIs send text fields as HTML: entities in titles ("&#8222;"), tags in descriptions.
      // shortcut: assumes every API's text is HTML, so a plain-text "a <b c" loses "<b c"; add a per-field config flag if a plain-text API appears.
      title: htmlText(get(item, f.title)),
      startAt: start.at,
      localDate: start.date,
      endAt: parseVenueTime(get(item, f.endAt), timeZone).at,
      doorsAt: parseVenueTime(get(item, f.doorsAt), timeZone).at,
      sourceUrl: text(f.sourceUrl),
      posterUrl: text(f.posterUrl),
      description: htmlText(get(item, f.description)),
      placeDescription: text(f.placeDescription),
      latitude: num(get(item, f.latitude)),
      longitude: num(get(item, f.longitude)),
      artists: list(get(item, f.artists)).map((name) => ({ name: htmlText(name) })),
      ticketOffers: ticketUrl ? [{ url: ticketUrl }] : [],
      sourceTags: Object.entries(tags).flatMap(([field, kind]) =>
        list(get(item, field)).flatMap((v) => (str(v) ? [{ value: str(v), field, kind }] : [])),
      ),
    };
  });
};
