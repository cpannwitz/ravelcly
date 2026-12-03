import * as cheerio from 'cheerio';
import type { Reader } from '../pipeline.ts';
import { list, parseVenueTime, str } from './values.ts';

type Node = Record<string, any>;
// "MusicEvent", "schema:MusicEvent" and "https://schema.org/MusicEvent" alike
const term = (v: unknown) => str(v)?.split(/[/:]/).pop();
// Some sites HTML-escape JSON-LD strings ("S&auml;chsisch"). A textarea decodes entities without reading "<3" as a tag.
const plainText = (v: unknown) => {
  const s = str(v);
  return s && cheerio.load(`<textarea>${s}</textarea>`)('textarea').text();
};

// Studentenclub Bärenzwinger sends "€"; the Listing schema takes ISO 4217 codes.
const currency = (v: unknown) => {
  const c = str(v)?.trim();
  return c === '€' ? 'EUR' : c?.toUpperCase() || undefined;
};

const EVENT_TYPES = new Set(['Event', 'MusicEvent']);
const AVAILABILITY: Record<string, 'available' | 'sold_out'> = {
  InStock: 'available',
  LimitedAvailability: 'available',
  PreOrder: 'available',
  PreSale: 'available',
  SoldOut: 'sold_out',
};
const DOOR_SALE = /abendkasse|tageskasse|box office|at the door/i;

/** Every node in a JSON-LD document, through @graph and ItemList wrappers. */
const nodes = (v: unknown): Node[] =>
  list(v).flatMap((n) =>
    n && typeof n === 'object'
      ? [n, ...nodes(n['@graph']), ...nodes(list(n.itemListElement).map((i) => i?.item ?? i))]
      : [],
  );

// German sites write "15,50"; text like "ab 15 €" gives no price
const price = (v: unknown) => (typeof v === 'number' ? v : /^\d+([.,]\d+)?$/.test(str(v) ?? '') ? Number(str(v)!.replace(',', '.')) : undefined);

// schema.org Events carry no genre or category, so this reader stores no Source Tags.
export const readJsonLd: Reader = ({ body, timeZone }) => {
  const $ = cheerio.load(body);
  const events = $('script[type="application/ld+json"]')
    .toArray()
    .flatMap((script) => {
      try {
        return nodes(JSON.parse($(script).text()));
      } catch {
        return []; // one broken block shouldn't hide the page's other Events
      }
    })
    .filter((n) => list(n['@type']).some((t) => EVENT_TYPES.has(term(t)!)));

  // An Event is keyed by its @id or URL; one without, or sharing it with another Event on the page, adds its start.
  // shortcut: a key changes when a shared URL becomes unique or a keyless Event moves, giving a second Concert; same-Concert matching (#6) should merge them.
  const id = (e: Node) => str(e['@id']) ?? str(e.url);
  const ids = events.map(id);
  return events.map((e) => {
    const start = str(e.startDate);
    const doors = str(e.doorTime);
    const own = id(e);
    const shared = !own || ids.indexOf(own) !== ids.lastIndexOf(own);
    const startTime = parseVenueTime(start, timeZone);
    return {
      sourceKey: shared ? `${own ?? str(e.name) ?? ''}#${start}` : own,
      title: plainText(e.name),
      startAt: startTime.at,
      localDate: startTime.date,
      endAt: parseVenueTime(e.endDate, timeZone).at,
      // doorTime may be just a time, on the start's day
      doorsAt: parseVenueTime(doors && /^\d{1,2}:/.test(doors) ? `${start?.split(/[T ]/)[0]}T${doors}` : doors, timeZone).at,
      sourceUrl: str(e.url),
      posterUrl: list(e.image).map((i) => str(i) ?? str(i?.url))[0],
      description: plainText(e.description),
      artists: list(e.performer).map((p) => ({
        name: plainText(p) ?? plainText(p?.name),
        links: [p?.url, ...list(p?.sameAs)].map(str).filter(Boolean),
      })),
      // An Offer with neither link nor price is skipped rather than made invalid.
      ticketOffers: list(e.offers).filter((o) => str(o?.url) || price(o?.price) !== undefined).map((o) => ({
        seller: plainText(o?.seller?.name) ?? plainText(o?.seller),
        url: str(o?.url),
        price: price(o?.price),
        currency: currency(o?.priceCurrency),
        availability: DOOR_SALE.test(plainText(o?.name) ?? '') ? 'at_door_only' : AVAILABILITY[term(o?.availability) ?? ''],
      })),
    };
  });
};
