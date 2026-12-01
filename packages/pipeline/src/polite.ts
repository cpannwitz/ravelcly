import { setTimeout } from 'node:timers/promises';
import robotsParserCjs from 'robots-parser';
import type { Fetcher } from './pipeline.ts';

// Contact URL is the repo until stagepoi.com serves a page (docs/legal/venue-websites.md).
const USER_AGENT = 'Stagepoi/0.1 (+https://github.com/cpannwitz/stagepoi)';
const MAX_REDIRECTS = 5; // RFC 9309 §2.3.1.2
// robots-parser is CommonJS (`module.exports = fn`) but its types declare an ES default export.
const robotsParser = robotsParserCjs as unknown as typeof robotsParserCjs.default;

/**
 * One run's polite client (VISION.md "Politeness"): at most one request per host every `hostDelayMs`,
 * our User-Agent on every request, opt-out files fetched once per origin, and redirects followed hop by hop
 * so every hop is throttled and, for pages, opt-out-checked before it is requested.
 */
export function politeClient(fetcher: Fetcher, hostDelayMs: number) {
  const lastRequest = new Map<string, number>();
  const files = new Map<string, Promise<{ status: number; body: string }>>(); // opt-out files by URL, fetched once per run

  async function request(url: string, headers: Record<string, string>): Promise<Response> {
    const host = new URL(url).host;
    const wait = (lastRequest.get(host) ?? -Infinity) + hostDelayMs - Date.now();
    if (wait > 0) await setTimeout(wait);
    lastRequest.set(host, Date.now());
    return fetcher(url, { headers: { ...headers, 'user-agent': USER_AGENT }, redirect: 'manual' });
  }

  async function follow(
    url: string,
    headers: Record<string, string>,
    checkOptOut: boolean,
  ): Promise<{ res: Response } | { reserved: string }> {
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      const reserved = checkOptOut ? await optOut(url) : null;
      if (reserved) return { reserved };
      const res = await request(url, headers);
      const location = res.headers.get('location');
      if (res.status < 300 || res.status >= 400 || res.status === 304 || !location) return { res };
      url = new URL(location, url).href;
    }
    throw new Error(`more than ${MAX_REDIRECTS} redirects`);
  }

  // Network errors propagate, so the Fetch is recorded as failed.
  const file = (url: string) => {
    if (!files.has(url)) {
      files.set(
        url,
        follow(url, {}, false).then(async (r) => {
          const res = (r as { res: Response }).res; // opt-out files aren't opt-out-checked
          return { status: res.status, body: await decodeBody(res) };
        }),
      );
    }
    return files.get(url)!;
  };
  const bodyIfOk = async (url: string) => {
    const { status, body } = await file(url);
    return status >= 200 && status < 300 ? body : null;
  };
  const disallows = (rulesTxt: string, url: string) =>
    robotsParser(`${new URL(url).origin}/robots.txt`, rulesTxt).isAllowed(url, USER_AGENT) === false;

  /**
   * Why fetching `url` is reserved, or null when it's allowed. Checks robots.txt, ai.txt and TDMRep
   * (docs/legal/tdm-text-and-data-mining.md, "What counts as a machine-readable reservation").
   */
  async function optOut(url: string): Promise<string | null> {
    const { origin, pathname } = new URL(url);
    // RFC 9309 §2.3.1: a missing robots.txt (4xx) allows everything; an unreachable one (5xx) means don't
    // crawl now. That's a failed attempt, not an opt-out, so it must not delete stored Fetches.
    const robots = await file(`${origin}/robots.txt`);
    if (robots.status >= 500) throw new Error(`robots.txt is unreachable (HTTP ${robots.status})`);
    const robotsTxt = (await bodyIfOk(`${origin}/robots.txt`)) ?? '';
    if (disallows(robotsTxt, url)) return 'robots.txt disallows this URL';
    // shortcut: any `=n` in an IETF AI-preferences Content-Usage line reserves the whole site, whatever its path or category; refine once the AIPREF drafts settle
    if (/^\s*content-usage\s*:.*=\s*n\b/im.test(robotsTxt)) return 'robots.txt Content-Usage reserves AI use';

    const aiTxt = await bodyIfOk(`${origin}/ai.txt`); // same syntax as robots.txt
    if (aiTxt !== null && disallows(aiTxt, url)) return 'ai.txt disallows this URL';

    const tdmrep = await bodyIfOk(`${origin}/.well-known/tdmrep.json`);
    if (tdmrep !== null && tdmrepReserves(tdmrep, pathname)) return 'tdmrep.json reserves TDM rights';
    return null;
  }

  /** Requests a page: the final Response, or the opt-out that stopped it before any hop was requested. */
  const page = (url: string, headers: Record<string, string>) => follow(url, headers, true);

  return { page };
}

/**
 * A response body as the text the Source meant: charset from a byte order mark, else the content-type header,
 * else the XML declaration, else an HTML `<meta charset>` / http-equiv, else UTF-8 (WHATWG order).
 * An unknown charset label falls back to UTF-8.
 */
export async function decodeBody(res: Response): Promise<string> {
  const bytes = new Uint8Array(await res.arrayBuffer());
  const [b0, b1, b2] = bytes;
  const bom =
    b0 === 0xef && b1 === 0xbb && b2 === 0xbf ? 'utf-8' : b0 === 0xff && b1 === 0xfe ? 'utf-16le' : b0 === 0xfe && b1 === 0xff ? 'utf-16be' : undefined;
  // shortcut: like the HTML prescan, only the first 1024 bytes are searched for a declaration; widen it if a Venue page puts its meta later
  const head = new TextDecoder('latin1').decode(bytes.subarray(0, 1024)); // the declarations are ASCII
  const label =
    bom ??
    /charset\s*=\s*["']?([\w.:-]+)/i.exec(res.headers.get('content-type') ?? '')?.[1] ??
    /^\s*<\?xml[^>]*\bencoding\s*=\s*["']([\w.:-]+)/.exec(head)?.[1] ??
    /<meta\b[^>]*\bcharset\s*=\s*["']?([\w.:-]+)/i.exec(head)?.[1];
  let decoder: TextDecoder;
  try {
    decoder = new TextDecoder(label ?? 'utf-8');
  } catch {
    decoder = new TextDecoder('utf-8');
  }
  return decoder.decode(bytes);
}

/** A reservation the response itself carries: TDMRep header or meta tag, or `noai` (X-Robots-Tag, meta robots). */
export function responseOptOut(res: Response, body: string): string | null {
  if (res.headers.get('tdm-reservation')?.trim() === '1') return 'tdm-reservation header';
  if (/\bnoai\b/i.test(res.headers.get('x-robots-tag') ?? '')) return 'X-Robots-Tag noai';
  if (!res.headers.get('content-type')?.includes('html')) return null;
  for (const [tag] of body.matchAll(/<meta\b[^>]*>/gi)) {
    // (?<![\w-]) so `data-name` / `data-content` attributes don't count
    const name = /(?<![\w-])name\s*=\s*["']?([\w-]+)/i.exec(tag)?.[1]?.toLowerCase();
    const content = /(?<![\w-])content\s*=\s*["']?([^"'>]*)/i.exec(tag)?.[1] ?? '';
    if (name === 'tdm-reservation' && content.trim() === '1') return 'tdm-reservation meta tag';
    if (name === 'robots' && /\bnoai\b/i.test(content)) return 'robots meta noai';
  }
  return null;
}

/** TDMRep well-known file: the first rule whose location matches the path decides. */
function tdmrepReserves(json: string, pathname: string): boolean {
  let rules: unknown;
  try {
    rules = JSON.parse(json);
  } catch {
    return false; // shortcut: a malformed tdmrep.json counts as no reservation; treat it as reserved if a Venue ever ships one
  }
  if (!Array.isArray(rules)) return false;
  const rule = rules.find((r) => typeof r?.location === 'string' && pathPattern(r.location).test(pathname));
  return rule?.['tdm-reservation'] === 1;
}

/** A TDMRep location (robots.txt path syntax): a prefix where `*` matches anything and a trailing `$` anchors the end. */
function pathPattern(path: string): RegExp {
  const anchored = path.endsWith('$');
  const body = (anchored ? path.slice(0, -1) : path)
    .split('*')
    .map((part) => part.replace(/[.+?^${}()|[\]\\]/g, '\\$&'))
    .join('.*');
  return new RegExp(`^${body}${anchored ? '$' : ''}`);
}
