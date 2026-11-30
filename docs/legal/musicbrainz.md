# MusicBrainz (+ Cover Art Archive)

- **Status:** `allowed: open` (core data, CC0) / `allowed: non-commercial` (tags, genre associations, ratings: CC BY-NC-SA 3.0) / Cover Art: `link-only`
- **Last checked:** 2026-11-28 · **Recheck by:** 2027-05-28 (+6 months)

## What we use it for
Artist identity backbone (MBIDs, aliases), `inc=url-rels` for External Links and embed IDs, URL lookup for pasted links, genres for recommendations.

## Allowed
- Keyless web service; "Non-commercial use of this web service is free" ([API](https://musicbrainz.org/doc/MusicBrainz_API)).
- 1 req/s average per IP, with a meaningful User-Agent incl. contact info, "otherwise 503" ([rate limiting](https://musicbrainz.org/doc/MusicBrainz_API/Rate_Limiting)).

## Forbidden / restricted
- Commercial use of the web service: contact MetaBrainz / commercial plans.
- Supplementary data, "user submitted annotations, tags (including genre associations) and ratings", is CC BY-NC-SA 3.0 ([database](https://musicbrainz.org/doc/MusicBrainz_Database)): non-commercial, share-alike.
- Cover art: copyright belongs to the rights holders. "Link (hotlink) it, don't copy it, and only show it in the context of that release."

## What we may store
- **open**: MBIDs, names, aliases, artist type, area, dates, relationships, URL rels, the Genre entity itself.
- **non-commercial**: genre/tag associations and ratings, each tagged with Source so they can be dropped or swapped for Wikidata (CC0) if Stagepoi monetises.
- Cover Art: URL only.

## Attribution / display
- CC BY-NC-SA data needs attribution to MusicBrainz **[exact form not researched]**.

## Open doubts / unverified
- ShareAlike "may force derived genre data under the same licence".
- Cover Art Archive licence pages not read. Event-entity coverage of small gigs poor **[unverified]**.

## Evidence
- [music-apis/musicbrainz.md](../research/music-apis/musicbrainz.md), [dresden-concert-sources.md](../research/dresden-concert-sources.md) §4, [ADR 0005](../adr/0005-data-allowlist-non-commercial.md)
