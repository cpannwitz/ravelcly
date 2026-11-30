# Last.fm

Researched 2026-11-28 (ToS fetched directly; no date on the page). **Updated 2026-11-29: from 2026-12-01 every non-scrobbling API method needs a key owned by a Last.fm Pro subscriber** (details in `import-routes.md` § Last.fm verification).

## What it is / access model

- Last.fm API v2. ~~A free API key for any registered Last.fm user (ToS §2.2).~~ **From 2026-12-01, "holding a Last.fm API key will require a Last.fm Pro subscription" (announced 2026-11-18) [4]. Since the 2026-11-26 update, only scrobbling and auth methods (`track.scrobble`, `track.updateNowPlaying`, `track.removeNowPlaying`, `auth.getSession`, `auth.getToken`) stay free; "any API methods other than the above" need Pro [5].** End users don't need Pro; the key owner does [4]. Pro costs $4.99/month or $49.99/year **[price from a search snippet; the page returns HTTP 402 to fetches]**.
- **"Pro covers personal use, so you'll need a commercial or research licence instead"**: email partners@last.fm [4]. A public app serving other users is plausibly not "personal use" **[interpretation]**.
- **Public profile data needs no OAuth** (but needs a Pro key from 2026-12-01): `user.getTopArtists` says "This service does not require authentication". The `period` parameter takes overall, 7day, 1month, 3month, 6month or 12month [2]. The same applies to `user.getRecentTracks`, `library.getArtists` and `user.getLovedTracks` [3].
- Last.fm itself imports Spotify listening through its own scrobbling connection, so a Spotify user can link Spotify → Last.fm and Stagepoi reads Last.fm **[the Last.fm–Spotify connection was not re-verified]**.

## Capabilities against our features

| Feature | Status |
|---|---|
| Favourite / top artists | `user.getTopArtists` (with MBIDs where known) [2], `library.getArtists` [3] |
| Listening history | `user.getRecentTracks` pages through the full scrobble history [3] |
| Genres / tags | `artist.getTopTags` (crowd tags) [3] |
| Similar artists | `artist.getSimilar` [3] |
| Images | **excluded** from the licence (see below) |
| Embeds / previews | none |
| Tour/event data | none (the events API is long gone) |
| Login | Last.fm web auth (session key). Only needed for write calls and private data |

## Limits

- §4.4: Last.fm sets limits "in our sole discretion" ("the number of API requests that you may make or the number of users you may serve"). No numbers are published [1].
- §4.3: the **Reasonable Usage Cap is 100 MB** of Last.fm Data stored or used "in total at any time". You must "implement suitable caching in accordance with the HTTP headers" [1].

## ToS (Last.fm API Terms of Service)

- **Non-commercial**: "You are permitted to use the Last.fm Data solely for non-commercial purposes" (§3.1). Commercial use without an agreement is "a material breach" (§3.2) [1].
- **Approval for public pages**: "You agree to only give public access to pages using Last.fm's web services that have been previously approved by Last.fm in writing." (§2.7) [1]
- **Attribution**: a "powered by AudioScrobbler" button that links back; artist pages link to `last.fm/music/<artist>`; placements are "subject to approval" (§2.7) [1].
- **Images**: "You will not use any audio, audiovisual, images and/or artwork, whether or not accessible through the API, and all such content is expressly excluded from this Agreement" (§5.1.8) [1].
- **Users**: you must not use the data "to personally identify or contact any User" (§5.1.6) [1].
- Possible future revenue share: Last.fm "reserves the right to share in revenue generated from your use" [1].
- Delete all data on termination (§9.3). Law: England (§10.7) [1].

## Red flags

- **2026-12-01: all read methods (`user.getTopArtists`, `library.getArtists`, `user.getRecentTracks`) need a Pro-owned key, and Pro covers personal use only. A public Stagepoi needs a commercial or research licence from partners@last.fm [4][5].**
- **§2.7 requires written approval before any public page uses Last.fm data. Fine for founder and friends; for a public launch, email Last.fm first.**
- **The 100 MB total storage cap: store only the derived favourite (MBID + name + rank), not raw scrobbles.**
- **Images are excluded. Never display Last.fm artist images.**
- **Non-commercial only. A paid AI tier that uses Last.fm data would need a commercial agreement.**
- **The ToS has no AI clause. Feeding Last.fm-derived favourites to an LLM is not prohibited but not explicitly allowed [interpretation].**

## Verdict

- **Favourite-Artist sync: founder-only, with care** (personal use under the founder's Pro subscription). **Public: avoid**, unless partners@last.fm grants a licence. Send Last.fm users to ListenBrainz instead: they can import their Last.fm history there (LB reported a surge of Last.fm imports on 2026-11-23). Whether LB's importer survives 2026-12-01 is **[unverified]**. *(Changed 2026-11-29; it was "use".)*
- **Attendance history and stats: founder-only.** Compute stats on the fly, keep under the cap.
- **Genres: use with care** (crowd tags; prefer MusicBrainz/Wikidata as primary).
- **Images: avoid.**

## Sources

1. Last.fm API Terms of Service: https://www.last.fm/api/tos
2. user.getTopArtists: https://www.last.fm/api/show/user.getTopArtists
3. Last.fm API method list: https://www.last.fm/api
4. Last.fm Support, "API keys will require Pro from 1st December" (2026-11-18): https://support.last.fm/t/api-keys-will-require-pro-from-1st-december/121030
5. Last.fm Support, "API Update: Pro will not be required to use scrobbling methods" (2026-11-26): https://support.last.fm/t/api-update-pro-will-not-be-required-to-use-scrobbling-methods/121188
