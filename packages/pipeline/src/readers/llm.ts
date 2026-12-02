import * as cheerio from 'cheerio';
import { generateText, Output } from 'ai';
import { z } from 'zod';
import { MUSIC_RULE, type Model } from '../llm.ts';
import type { Reader } from '../pipeline.ts';
import { parseVenueTime } from './values.ts';

// JSON-friendly on purpose: the model writes plain strings, the reader turns them into ListingFacts,
// and readListings validates those with the Listing Zod schemas like any other reader's.
const LlmListings = z.object({
  listings: z.array(
    z.object({
      title: z.string(),
      date: z.string().describe('YYYY-MM-DD'),
      startTime: z.string().optional().describe('HH:MM, 24-hour, as on the page; omit if not given'),
      artists: z.array(z.string()).describe('performers named for this event, in billing order'),
      url: z.string().optional().describe("the event's own page, if linked"),
      ticketUrl: z.string().optional(),
      isMusic: z.boolean().describe(MUSIC_RULE),
    }),
  ),
});

// shortcut: pages over this many characters are cut off; split them into chunks if a Venue's programme gets cut.
const MAX_PAGE_CHARS = 60_000;

/** A page as plain text, with each link's absolute URL after its text, so the model can return links. */
function pageText(body: string, url: string | undefined): string {
  const $ = cheerio.load(body);
  $('script, style, noscript, template, svg, iframe, head').remove();
  $('a[href]').each((_, a) => {
    const href = URL.parse($(a).attr('href')!, url)?.href;
    if (href?.startsWith('http')) $(a).text(`${$(a).text()} [${href}]`); // .text() escapes; a string to .append() is parsed as HTML
  });
  $('br, p, div, li, tr, h1, h2, h3, h4, h5, h6, article, section').after('\n');
  return $('body').text().replace(/[ \t]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim().slice(0, MAX_PAGE_CHARS);
}

/**
 * The LLM extractor: a Venue page with no structure a selector could rely on → candidate Listings, each
 * classified as music or not. Reads only the one page, like the HTML reader.
 * shortcut: a page the model fails on (outage, malformed answer) stays one failed Listing until `reextract --failed`
 * or the page changes; retry such Fetches automatically if outages turn out to be common.
 */
export const readLlm =
  (model: Model): Reader =>
  async ({ body, url, fetchedAt, timeZone }) => {
    const { output } = await generateText({
      model,
      output: Output.object({ schema: LlmListings }),
      system:
        'You extract the upcoming events from a venue web page. Return every event listed, with the facts the page states; ' +
        `never guess. Dates without a year are the next such date after ${fetchedAt.toISOString().slice(0, 10)}.`,
      prompt: pageText(body, url),
    });
    return output.listings.map((l) => {
      const start = parseVenueTime(l.startTime ? `${l.date}T${l.startTime}` : l.date, timeZone);
      return {
        sourceKey: l.url ?? `${l.title}#${start.date ?? start.at?.toISOString() ?? l.date}`,
        title: l.title,
        startAt: start.at,
        localDate: start.date,
        artists: l.artists.map((name) => ({ name })),
        sourceUrl: l.url,
        ticketOffers: l.ticketUrl ? [{ url: l.ticketUrl }] : [],
        isMusic: l.isMusic,
      };
    });
  };
