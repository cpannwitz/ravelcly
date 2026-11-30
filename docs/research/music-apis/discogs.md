# Discogs

Researched 2026-11-28. **The API docs and API Terms are behind a Cloudflare challenge (HTTP 403 to non-browser clients), so the clauses below are secondhand [unverified]** until read in a browser.

## What it is / access model

- Discogs API: free, with OAuth or a personal token. Covers database (artists, releases, labels), user collection, wantlist and marketplace data **[unverified]**.
- **Monthly data dumps** of releases, artists, labels and masters as XML, "made available under the CC0 No Rights Reserved license" (2008–2026) [1].

## Capabilities against our features

| Feature | Status |
|---|---|
| Favourite artists | a user's collection / wantlist (record collectors only) **[unverified]** |
| Genres / styles | release `genres` and fine-grained `styles` (e.g. "Crust", "Post-Punk"). **In the CC0 dumps** [1]. Very good for recommendations |
| Images | API images are "Restricted Data" (not CC0) per developer readings **[unverified]** |
| Previews / events | none |

## ToS (secondhand, API Terms last updated 2025-05-27 per developers quoting them) [2]

- "Data provided by Discogs" notice with a link to the discogs.com page next to any Discogs data **[unverified]**.
- Do not show data more than **6 hours** older than discogs.com; don't cache longer **[unverified]**.
- The API serves both CC0 Data and "Restricted Data" (marketplace, images, user data); commercial use of Restricted Data is restricted **[unverified]**.

## Red flags

- **The 6-hour freshness rule makes storing API data impractical. Use the CC0 dumps instead.**
- **Images: don't use them until the official terms are read.**

## Verdict

- **Genres and styles: use, via the CC0 monthly dumps only** (offline import, matched via MusicBrainz url-rels to Discogs IDs). No API terms apply to CC0 dump data.
- **Favourite-Artist sync and images: avoid.**

## Sources

1. Discogs data dumps (CC0): https://data.discogs.com/
2. Discogs API Terms of Use (could not be fetched, 403): https://support.discogs.com/hc/en-us/articles/360009334593-API-Terms-of-Use. Secondhand quotes in e.g. https://github.com/WOIII-me/Discogs-MCP/pull/69
