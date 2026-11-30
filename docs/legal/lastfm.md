# Last.fm

- **Status:** `allowed: non-commercial`, **founder-only** from 2026-12-01 (public use needs a licence); images `avoid`
- **Last checked:** 2026-11-29 · **Recheck by:** 2027-05-29 (+6 months)

## What we use it for
Founder's own favourite/top artists and history (`user.getTopArtists`, `library.getArtists`, `user.getRecentTracks`), crowd tags.

## Allowed
- Non-commercial use: "You are permitted to use the Last.fm Data solely for non-commercial purposes" (§3.1, [API ToS](https://www.last.fm/api/tos)).
- From 2026-12-01, with a key owned by a Pro subscriber: "Pro covers personal use" ([2026-11-18](https://support.last.fm/t/api-keys-will-require-pro-from-1st-december/121030), [2026-11-26](https://support.last.fm/t/api-update-pro-will-not-be-required-to-use-scrobbling-methods/121188)).

## Forbidden / restricted
- "any API methods other than the above" (scrobbling/auth) need Pro; other projects "need a commercial or research licence instead" (partners@last.fm).
- §2.7: "You agree to only give public access to pages using Last.fm's web services that have been previously approved by Last.fm in writing."
- §4.3: Reasonable Usage Cap of **100 MB** stored "in total at any time"; honour HTTP cache headers.
- §5.1.8: images and artwork "expressly excluded from this Agreement".
- §5.1.6: not "to personally identify or contact any User". Delete all data on termination (§9.3).

## What we may store
- **non-commercial**: the derived Favourite (MBID + name + rank + source = lastfm), under the 100 MB cap. Not raw scrobbles.

## Attribution / display
- "powered by AudioScrobbler" button linking back; artist pages link to `last.fm/music/<artist>`; placements "subject to approval" (§2.7).

## Open doubts / unverified
- ToS could not be re-read on 2026-11-29 (HTTP 402). Pro price ($4.99/month) from a snippet.
- No AI clause: feeding Last.fm-derived favourites to an LLM is "not prohibited but not explicitly allowed".
- "reserves the right to share in revenue".

## Evidence
- [music-apis/lastfm.md](../research/music-apis/lastfm.md), [music-apis/import-routes.md](../research/music-apis/import-routes.md) § Last.fm verification
