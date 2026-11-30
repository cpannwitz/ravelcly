# ListenBrainz (MetaBrainz)

Researched 2026-11-28.

## What it is / access model

- An open-source listen tracker run by the non-profit MetaBrainz Foundation (Last.fm-like). It is keyed on MusicBrainz MBIDs. Free; each user has a personal token (`Authorization: Token <token>`) [1].
- A "descriptive User-Agent header with contact information" is required, and each client app must "never make more than ONE call per second". Rate-limit headers are sent; over the limit you get 429 [1].
- Commercial use of MetaBrainz services: personal / non-commercial users pay $0. Companies with revenue use the commercial tiers (Non-profit $0, Stealth start-up $0, Bronze from $100/month, and up) [2].
- Users can import history into ListenBrainz, including from a **Spotify extended streaming history export** (shipped around August 2025 per community reports **[unverified against release notes]**) [3], and connect Spotify for ongoing listens through ListenBrainz's own Spotify integration **[unverified]**.

## Capabilities against our features

| Feature | Status |
|---|---|
| Top artists | `GET /1/stats/user/(user_name)/artists` [4] |
| Listening history | user listens endpoint (Core API) [5] |
| Similar artists / radio | `GET /1/lb-radio/artist/(seed_artist_mbid)` returns similar artists and recordings [5] |
| Metadata / tags | `GET /1/metadata/artist/` (area, begin year, tags…) [6]. Popularity: `/1/popularity/top-recordings-for-artist/` [7] |
| Images / previews / events | none |
| Login | MusicBrainz OAuth / MetaBrainz account; the API itself uses a user token |

## ToS / data policy

- Listens are public by design on ListenBrainz profiles **[the dump licence (CC0) was not confirmed on a primary page]**.
- MetaBrainz commercial tiers apply once Stagepoi makes money [2].

## Red flags

- **Rate limit 1 req/s per client app. Batch syncs nightly.**
- **Small user base, so only power users will have a ListenBrainz account.**

## Verdict

- **Favourite-Artist sync: use.** It is the most aligned option (MBID-native, open, no AI ban found). Offer it next to Last.fm. It is also the cleanest place to send a Spotify user who wants their full history: they import the Spotify export into ListenBrainz, and Stagepoi reads top artists by username.
- **Recommendations (similar artists): use** for non-commercial use. Revisit the tier if monetised.

## Sources

1. ListenBrainz API docs (auth, rate limiting): https://listenbrainz.readthedocs.io/en/latest/users/api/index.html
2. MetaBrainz supporter account types: https://metabrainz.org/supporters/account-type
3. MetaBrainz community thread "Can the Spotify integration also import full history?": https://community.metabrainz.org/t/can-the-spotify-integration-also-import-full-history/681254
4. Statistics API: https://listenbrainz.readthedocs.io/en/latest/users/api/statistics.html
5. Core API: https://listenbrainz.readthedocs.io/en/latest/users/api/core.html
6. Metadata API: https://listenbrainz.readthedocs.io/en/latest/users/api/metadata.html
7. Popularity API: https://listenbrainz.readthedocs.io/en/latest/users/api/popularity.html
