# Venue websites (generic policy for small sites)

- **Status:** `allowed: open` for extracted facts, IDs and URLs only (see doubts on text and raw Fetches)
- **Last checked:** 2026-11-26 · **Recheck by:** 2027-05-26 (+6 months)

## What we use it for
The primary Source (Venue-first): iCal, RSS, JSON-LD, The Events Calendar REST, a venue's own JSON API, or thin HTML scrapers for the ~20–30 hand-picked Dresden Venues.

## Allowed
- Fetching each site politely (VISION.md "Politeness"): "at most one request every few seconds per site, at most one fetch per Source per day, robots.txt respected, skip unchanged content, and an honest User-Agent with a project contact address". Until the domain exists, the contact is the GitHub repo URL.
- Following links from a Venue's programme page to its per-Concert pages (e.g. Chemiefabrik's `/gigs/<id>/`), when the Source's config names them (`follow`): the daily limit counts the Source, so the programme page and up to 100 same-site pages make one daily fetch, each page robots/TDM-checked, throttled and conditionally requested like any other (founder's decision, issue #31). Links to other sites are never followed, and an opt-out on any of these pages retires the whole Source, as for a single-page Source.
- Prefer published feeds (`.ics`, RSS, JSON-LD, `wp-json/tribe/events/v1`) over HTML.
- Extracting Concert facts: title, Artists, Venue, start/end/doors, Ticket Offers (link, price, availability), source link, Lifecycle Status.
- Storing links found on the page (Artist pages, Bandcamp/SoundCloud/YouTube links) as candidate External Links.

## Forbidden / restricted
- Ignoring robots.txt, or exceeding one fetch per Source per day (followed pages included, see above).
- Calling a venue's undocumented own API (e.g. Alter Schlachthof / Junge Garde `/api/getEvents`) before asking or inspecting politely: research says "ask or inspect politely first".
- Downloading or re-hosting posters or photos: "poster URL (linked, never downloaded)" (VISION.md).
- Content behind a login, paywall or CAPTCHA: §44b UrhG covers only lawfully accessible works (see [tdm-text-and-data-mining.md](tdm-text-and-data-mining.md)). The HTML reader (`readers/html.ts`) sends no credentials, never follows links itself (only `fetchSources` does, as above), and reads nothing from a page with a password field or CAPTCHA.
- Social-media-only venues (e.g. Kukulida, Instagram only): "off-limits" (no scraping of social networks, VISION.md).
- Pulling a venue's ticket-shop page instead of its site: "counts as scraping a ticketing platform" (see [ticket-shops.md](ticket-shops.md)).
- Committing raw Fetches or venue HTML to the public repo: Fetches "contain copyrighted venue pages and newsletter emails, so they live only in the database or a gitignored `evals/fixtures/`" (ADR 0002).

## What we may store
- **open**: Stagepoi's own extracted facts (title, date/time, Venue, Artists, Ticket Offer links and prices), source URL, poster URL, External Link URLs.
- **Private, not open**: raw Fetches (as arrived) and the "original description text" (VISION.md). These are copyrighted text, kept in the DB only, never published or committed. See doubts.

## Attribution / display
- Every Concert keeps its source link; show it ("via <Venue site>") when displayed. Posters are hotlinked from the venue, never copied.

## Open doubts / unverified
- Resolved by ADR 0005: raw Fetches are private TDM copies under §44b UrhG; see [tdm-text-and-data-mining.md](tdm-text-and-data-mining.md) for opt-out checks, retention and what may be shown.
- No per-site terms or Impressum were read. EU/German database rights over a venue's listing and copyright in description text were **not researched**.
- Hotlinking posters may still need the rights holder's OK when displayed publicly **[unverified]**.

## Evidence
- [dresden-concert-sources.md](../research/dresden-concert-sources.md) §3b–3c, recommended stack
- [VISION.md](../VISION.md) (Politeness, Concert facts), [ADR 0002](../adr/0002-fetch-listing-concert.md)
