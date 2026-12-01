import { z } from 'zod';

const TicketOffer = z
  .object({
    seller: z.string().trim().min(1).optional(),
    url: z.url(),
    price: z.number().nonnegative().optional(), // in major units, e.g. 15.5
    currency: z.string().regex(/^[A-Z]{3}$/, 'ISO 4217 code').optional(),
    availability: z.enum(['available', 'sold_out', 'at_door_only']).optional(),
  })
  .refine((o) => o.price === undefined || o.currency !== undefined, 'a price needs its currency');

/**
 * Every Concert fact a Listing can carry. A Listing is stored with Extraction Status "ok" when it passes as given,
 * "partial" when it passes once its invalid optional facts are dropped, "failed" otherwise.
 */
export const ListingFacts = z
  .object({
    sourceKey: z.string().min(1), // stable per Source, e.g. an iCal UID
    title: z.string().trim().min(1),
    // `links`: Artist pages found next to the Listing, kept raw as candidate External Links
    artists: z.array(z.object({ name: z.string().trim().min(1), links: z.array(z.url()).default([]) })).default([]),
    localDate: z.iso.date().optional(), // when only the day is known; otherwise derived from startAt in the Venue's time zone
    startAt: z.date().optional(),
    endAt: z.date().optional(),
    doorsAt: z.date().optional(),
    ticketOffers: z.array(TicketOffer).default([]),
    sourceUrl: z.url().optional(),
    posterUrl: z.url().optional(), // linked, never downloaded
    description: z.string().optional(), // Source text: private TDM material (ADR 0005)
    // Raw labels as the Source gives them: `field` is where they were found, `kind` what the Source calls them
    sourceTags: z.array(z.object({ value: z.string().trim().min(1), field: z.string(), kind: z.string() })).default([]),
  })
  .refine((l) => l.startAt || l.localDate, { message: 'needs a start or a local date', path: ['startAt'] });
export type ListingFacts = z.infer<typeof ListingFacts>;

export type ExtractedListing =
  | { status: 'ok'; facts: ListingFacts }
  | { status: 'partial'; facts: ListingFacts; error: string }
  | { status: 'failed'; sourceKey?: string; error: string };

/** Validates one reader candidate, dropping invalid optional facts: the innermost bad list item, else the whole field. */
export function validateListing(raw: Record<string, unknown>): ExtractedListing {
  const asGiven = ListingFacts.safeParse(raw);
  if (asGiven.success) return { status: 'ok', facts: asGiven.data };
  const error = z.prettifyError(asGiven.error);

  const trimmed = structuredClone(raw);
  const holed = new Set<unknown[]>();
  for (const { path } of asGiven.error.issues) {
    const at = path.findLastIndex((p) => typeof p === 'number');
    const list = path.slice(0, at).reduce<any>((o, k) => o?.[k], trimmed);
    if (at > 0 && Array.isArray(list)) {
      delete list[path[at] as number]; // leaves a hole, so the other issues' indexes still hold
      holed.add(list);
    } else delete trimmed[path[0] as string];
  }
  for (const list of holed) list.splice(0, list.length, ...list.filter(() => true)); // filter skips holes

  const withoutInvalid = ListingFacts.safeParse(trimmed);
  if (withoutInvalid.success) return { status: 'partial', facts: withoutInvalid.data, error };
  return { status: 'failed', ...(typeof raw.sourceKey === 'string' && { sourceKey: raw.sourceKey }), error };
}

/** The service an External Link URL points to, with its ID where Stagepoi prefers one (MBID, then Wikidata Q-ID). */
export function externalLinkService(url: string): { service: string; externalId: string | null } {
  const { hostname, pathname } = new URL(url);
  const host = hostname.replace(/^www\./, '');
  const mbid = pathname.match(/^\/artist\/([0-9a-f-]{36})/i)?.[1];
  if (host === 'musicbrainz.org') return { service: 'musicbrainz', externalId: mbid ?? null };
  const qid = pathname.match(/^\/(?:wiki|entity)\/(Q\d+)/)?.[1];
  if (host === 'wikidata.org') return { service: 'wikidata', externalId: qid ?? null };
  return { service: host, externalId: null };
}

/** The calendar date of an instant in a time zone, as YYYY-MM-DD. */
export function localDate(instant: Date, timeZone: string): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone }).format(instant);
}
