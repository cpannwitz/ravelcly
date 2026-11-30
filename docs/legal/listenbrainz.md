# ListenBrainz (MetaBrainz)

- **Status:** `allowed: non-commercial`
- **Last checked:** 2026-11-29 · **Recheck by:** 2027-05-29 (+6 months)

## What we use it for
Later: favourite-Artist import by username (`GET /1/stats/user/<name>/artists`), similar artists (`/1/lb-radio/artist/...`). Also the place to send Spotify and Last.fm users who want their history imported.

## Allowed
- Free user token. Personal / non-commercial MetaBrainz use: $0 ([account types](https://metabrainz.org/supporters/account-type)).
- "never make more than ONE call per second"; "descriptive User-Agent header with contact information". LB blocks generic agents (release v-2026-09-02.0).

## Forbidden / restricted
- Commercial use: MetaBrainz commercial tiers (Bronze from $100/month) once Stagepoi makes money.

## What we may store
- The user's Favourite (MBID + name + source = listenbrainz, rank): **non-commercial**.

## Attribution / display
- Not stated in research.

## Open doubts / unverified
- ListenBrainz dump licence (CC0) "still not confirmed on a primary page". "Personal use of our datasets will always be free" (MetaBrainz datasets page).
- Whether the stats endpoint needs a token is unverified.
- Whether LB's Last.fm importer keeps working after 2026-12-01 is unknown.
- Spotify's terms bind LB, not Stagepoi, so the Spotify AI/ML ban does not flow through **[interpretation]**. Keep the `source` tag.

## Evidence
- [music-apis/listenbrainz.md](../research/music-apis/listenbrainz.md), [music-apis/import-routes.md](../research/music-apis/import-routes.md)
