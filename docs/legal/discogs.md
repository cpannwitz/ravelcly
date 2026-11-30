# Discogs

- **Status:** `allowed: open` (CC0 monthly dumps only) / API: `not evaluated`
- **Last checked:** 2026-11-28 · **Recheck by:** 2027-05-28 (+6 months)

## What we use it for
Genres and fine-grained styles from the CC0 data dumps, matched via MusicBrainz url-rels to Discogs IDs.

## Allowed
- Monthly dumps of releases, artists, labels and masters "made available under the CC0 No Rights Reserved license" ([data.discogs.com](https://data.discogs.com/)).

## Forbidden / restricted
- API terms (secondhand, **[unverified]**, page behind Cloudflare 403): "Data provided by Discogs" notice; don't show data more than 6 hours older than discogs.com; images and user/marketplace data are "Restricted Data".
- Images: "don't use them until the official terms are read."

## What we may store
- **open**: genres, styles and IDs from the dumps.

## Attribution / display
- None for CC0 dump data.

## Open doubts / unverified
- The [API Terms](https://support.discogs.com/hc/en-us/articles/360009334593-API-Terms-of-Use) were never read first-hand.

## Evidence
- [music-apis/discogs.md](../research/music-apis/discogs.md)
