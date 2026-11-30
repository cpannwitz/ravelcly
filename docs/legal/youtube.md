# YouTube / YouTube Music (IFrame embed, Data API, Takeout, Data Portability API)

- **Status:** Embed: `link-only` (video IDs + click-to-load player) · Data API sync: `avoid` · Data Portability API: `allowed: open` for Stagepoi's own Favourites, phase 2 (after verification) · Takeout upload: see [user-data-exports-gdpr.md](user-data-exports-gdpr.md)
- **Last checked:** 2026-11-29 · **Recheck by:** 2027-05-29 (+6 months)

## What we use it for
Previews: the best coverage for small bands, incl. live clips. Video/channel IDs from MusicBrainz, Wikidata (P2397), Venue pages or user pastes.

## Allowed
- Keyless IFrame embed and oEmbed. Ads on a page with other content of value.
- Storing a video ID found outside the API: "not API Data" **[interpretation]**.

## Forbidden / restricted ([Developer Policies](https://developers.google.com/youtube/terms/developer-policies))
- "must not charge users to watch content in an embedded YouTube player" (III.F.3.a per embeds.md; III.F.3.b per youtube-music.md).
- No modifying, building upon or blocking the player (III.I.6); no overlays; minimum 200×200 px; at most one autoplaying player.
- Data API: "After 30 calendar days, the API Client must either delete or refresh the stored data" (III.E.4.c); "must not ... create new or derived data or metrics" (III.E.4.h); "must not combine API Data from the different content owners" (III.E.2.b).
- "You must not use undocumented APIs without express permission." (III.D.7); never `ytmusicapi`.
- Data Portability API ([scopes](https://developers.google.com/data-portability/user-guide/scopes), [policy](https://developers.google.com/data-portability/policy), checked 2026-11-29): `dataportability.youtube.subscriptions` and `dataportability.youtube.music` are **Sensitive** (no CASA; CASA is "required for apps accessing Restricted Scopes"). Still needs Google app verification (privacy policy, demo video, consent screen with a call to action such as "Import from Google"), "enable billing", re-verification "annually". Users choose "one-time access… or time-based access for 30 or 180 days"; exports "every 24 hours until the consent expires". Use only for features "that have the primary purpose of allowing users to move" data; "Limit the use of data to providing or improving the appropriate use case or features"; transfers banned except listed cases. EEA, UK, CH users only; no users under 18.

## What we may store
- From the Data Portability API: Stagepoi's own Favourite (MBID + name + source = youtube) mapped via Wikidata P2397; discard the rest of the archive.
- `(artist_mbid, provider, url_or_id, found_via, checked_at)`: **open**. Never titles or thumbnails fetched via the Data API.

## Attribution / display
- Make clear YouTube is the source (III.F.2.a); disclose cookies (III.A.2.g). Click-to-load facade, no autoplay (§25 TDDDG **[interpretation]**). Keep embeds outside any paywall.

## Open doubts / unverified
- Clause number of the no-charge rule differs between research files (III.F.3.a vs III.F.3.b).
- Privacy-enhanced mode (`youtube-nocookie.com`) not found on the pages read.
- Data Portability API: whether billing incurs charges is not stated; country list read from search snippets only.

## Evidence
- [music-apis/youtube-music.md](../research/music-apis/youtube-music.md), [music-apis/embeds.md](../research/music-apis/embeds.md) § YouTube, [music-apis/import-routes.md](../research/music-apis/import-routes.md), [music-apis/import-routes-2.md](../research/music-apis/import-routes-2.md) §4
