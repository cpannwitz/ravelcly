# OpenStreetMap (Overpass API)

- **Status:** `allowed: open` (ODbL: attribution + share-alike; see doubts)
- **Last checked:** 2026-11-26 · **Recheck by:** 2027-05-26 (+6 months)

## What we use it for
Venue discovery seed: websites and coordinates for Venue Candidates (121 objects in Dresden, ~30–40 relevant after filtering).

## Allowed
- Overpass queries (`overpass-api.de`).
- Using OSM data as a seed, cross-checked against the SAX directory.

## Forbidden / restricted
- "OSM data is ODbL, so attribution and share-alike apply to derived databases" ([copyright](https://www.openstreetmap.org/copyright)).

## What we may store
- Coordinates, `website`, name, OSM ID of Venue Candidates, tagged with Source = OSM.

## Attribution / display
- "© OpenStreetMap contributors" wherever OSM-derived data is shown **[exact wording per copyright page not quoted in research]**.

## Open doubts / unverified
- ADR 0005's "open" class lists CC0, public domain and CC BY; **ODbL (share-alike) is not named**. Decide whether OSM-derived Venue data makes the Venue table a "derived database" that must be shared under ODbL.
- Overpass API usage policy (rate limits) not read.

## Evidence
- [dresden-concert-sources.md](../research/dresden-concert-sources.md) §3a
