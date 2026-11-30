# MusicBrainz (+ Cover Art Archive)

Researched 2026-11-28. Builds on `docs/research/dresden-concert-sources.md` §4 (identity backbone, 1 req/s, User-Agent rule).

## What it is / access model

- Open music encyclopedia (MetaBrainz Foundation). The web service is free, no key needed. "Non-commercial use of this web service is free"; for commercial use, contact them or see the commercial plans [1][2].
- Auth (OAuth, or digest, which is "deprecated and will be removed in August 2027") is only needed for user tags, user ratings and private collections [1].

## Capabilities against our features

| Feature | Status |
|---|---|
| Artist identity | MBIDs, aliases, `inc=url-rels` → Spotify, Deezer, Bandcamp, SoundCloud, YouTube, Wikidata links [1] |
| Genres / tags | `inc=genres` ("all the genres everyone has proposed") and `inc=tags` [1] |
| Attributes for recommendations | artist type, area / country, begin–end dates, relationships (members, instruments) **[instrument rels not re-checked]** |
| User favourites | public collections and user ratings/tags (with auth). Few people use these |
| Images | **none for artists.** Cover Art Archive has release covers only (`/release/{mbid}`, `/release-group/{mbid}`) [3] |
| Previews / events | none (MusicBrainz has an Event entity, but coverage of small gigs is poor **[unverified]**) |

## Limits

- 1 req/s average per IP, meaningful User-Agent (see existing research). Cover Art Archive: "There are currently no rate limiting rules in place" [3].

## Licence

- Core data (artists, releases, recordings, relationships, the Genre entity itself) is **CC0** [4].
- Supplementary data, which includes **"user submitted annotations, tags (including genre associations) and ratings"**, is **CC BY-NC-SA 3.0** [4]. "MusicBrainz users give the MetaBrainz Foundation the right to license this data for commercial use." [5]
- Cover art copyright belongs to the rights holders. The CAA licence pages were not read **[unverified]**.

## Red flags

- **Genre associations are NonCommercial + ShareAlike. They are free for Stagepoi now, but a paid tier using them needs a MetaBrainz commercial licence, and ShareAlike may force derived genre data under the same licence.**
- **Cover art is not CC-licensed artwork. Link (hotlink) it, don't copy it, and only show it in the context of that release.**

## Verdict

- **Identity: use** (backbone, unchanged).
- **Genres and attributes: use** for now, and record the source per value so that NC-licensed genres can be swapped for Wikidata (CC0) if Stagepoi monetises.
- **Images: avoid for artists.** Cover art only as linked release art.

## Sources

1. MusicBrainz API: https://musicbrainz.org/doc/MusicBrainz_API
2. MetaBrainz supporter account types: https://metabrainz.org/supporters/account-type
3. Cover Art Archive API: https://musicbrainz.org/doc/Cover_Art_Archive/API
4. MusicBrainz Database (core vs supplementary): https://musicbrainz.org/doc/MusicBrainz_Database
5. MusicBrainz Data License: https://musicbrainz.org/doc/About/Data_License
