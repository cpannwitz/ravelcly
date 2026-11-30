# JamBase Data API

- **Status:** `live-only` until the storage terms are read (ADR 0005 names JamBase as non-commercial; see doubts)
- **Last checked:** 2026-11-26 · **Recheck by:** 2027-05-26 (+6 months)

## What we use it for
Deferred. Concerts and artists as an Artist-based supplement.

## Allowed
- Developer plan, $0: 1,000 requests/month, 3,600/hour.
- "Non-commercial", attribution required ([compare plans](https://data.jambase.com/pricing/compare)).

## Forbidden / restricted
- Commercial use (paid plans start at $600/month, [pricing](https://apidocs.jambase.com/pricing)).
- Storage terms: "not on that page" (unknown).

## What we may store
- Pending: **non-commercial** class if the storage terms allow it; until then nothing beyond live use.

## Attribution / display
- Attribution required; exact form not recorded.

## Open doubts / unverified
- **Contradiction**: ADR 0005 lists JamBase as storable non-commercial data, but the research did not find its storage terms. Read the full API terms before storing anything.
- Depth of German/Dresden coverage unverified.

## Evidence
- [dresden-concert-sources.md](../research/dresden-concert-sources.md) §1 (sources [13], [14])
