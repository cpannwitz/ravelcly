# SAX / cybersax.de

- **Status:** `avoid` until permission. Automated crawling of the whole calendar is the "systematic extraction" that the EU database right (§87b UrhG) protects against, even though single facts are free. Ask SAX for permission (or a feed) by email; until then, manual lookups by the founder only. Prefer a better Source if one turns up.
- **Last checked:** 2026-11-26 · **Recheck by:** 2027-05-26 (+6 months)

## What we use it for
Daily safety-net crawl of Dresden's city magazine calendar (`/terminal/day/YYYY/MM/DD/`, ~30 pages for a month ahead) to catch Concerts at unregistered Venues and cross-check; venue directory (`/terminal/adressen/address/<slug>/`) for Venue discovery.

## Allowed
- Polite crawling: "robots.txt disallows only `/cgi-bin/`" [probed 2026-11-26]. Research calls it the "best local secondary source for polite scraping".
- Using ticket-link domains found there (reservix, eventim-light, tixforgigs) to identify promoters.

## Forbidden / restricted
- More than one fetch per page per day; anything robots.txt disallows.
- Copying SAX's editorial text or images into the public product.

## What we may store
- **open**: extracted Concert facts, Venue Candidate names/addresses, ticket and source URLs.
- **Private**: raw Fetches (DB only, ADR 0002).

## Attribution / display
- Keep the SAX day-page URL as source link. Source Rank: below the Venue's own Source and ticket shops.

## Open doubts / unverified
- SAX's terms of use / Impressum were **not read**. SAX Stadtmagazin UG is also a promoter.
- A daily crawl of a whole calendar may touch the EU sui generis database right (systematic extraction of a substantial part) **[not researched]**. Consider asking SAX for permission once the crawl is stable.
- No RSS/iCal/JSON-LD found; HTML only.

## Evidence
- [dresden-concert-sources.md](../research/dresden-concert-sources.md) TL;DR, §2, recommended stack
