# Spotify

Researched 2026-11-28. **[unverified]** marks claims I could not confirm against a primary source. Builds on `docs/research/dresden-concert-sources.md` §4.

## What it is / access model

- Web API, OAuth 2.0 (Authorization Code + PKCE). Free to register on the Developer Dashboard [1].
- **Development Mode** (the only mode open to individuals): "Up to 5 authenticated Spotify users", each added by hand to the app's allowlist. Unlisted users get HTTP 403. "The app owner must have a Spotify Premium account for apps in development mode to function." [1]
- Premium + 5-user cap + (then) one Client ID: new Client IDs since 2026-02-11, existing ones since 2026-03-09 [2].
- 2026-07-23: Client IDs per developer raised **from 1 to 25**, but "All your Development Mode Client IDs share a single quota" (quota counted per developer account). The post does not change the 5-user cap [3]. So you cannot get around the cap by adding apps.
- **Extended Quota Mode**: "as of May 15th 2025, Spotify only accepts applications from organizations (not individuals)". It needs a registered business, a launched service, **at least 250k MAUs**, key markets and commercial viability, and review takes up to 6 weeks [1]. **Closed to Stagepoi.**

## Capabilities against our features

| Feature | Status (Dev Mode, new app, 2026-11-28) |
|---|---|
| Followed artists | `GET /me/following` **available** (listed under "Endpoints still available") [4] |
| Top artists | `GET /me/top/{type}` **available** [4] |
| Listening history | `GET /me/player/recently-played` **available** [4], last 50 tracks only **[unverified: limit not re-read]** |
| Saved tracks (artists derived) | `GET /me/tracks` not removed [4] |
| Artist lookup | `GET /artists/{id}` only. Batch `GET /artists` and `GET /artists/{id}/top-tracks` **removed** [4] |
| Genres | `genres` on Artist is marked **"Deprecated"** [5] |
| Popularity / followers | **removed** from Artist [4] |
| Related artists, recommendations, audio features | **unavailable** to apps registered on or after 2024-11-27 [6] |
| 30 s preview URL | removed from multi-get responses since 2024-11-27 [6]; not mentioned in the 2026 guide **[unverified for single-track lookups]** |
| Artist images | `images` on Artist, not deprecated [5] |
| Embeds | Spotify Embed (iframe, `open.spotify.com/embed/artist/{id}`) needs no API key. It plays previews for logged-out users and full tracks for logged-in users **[unverified: playback behaviour not stated on the page]** [7] |
| Tour/event data | none in the Web API |
| Login | "Sign in with Spotify" is the same OAuth app, so it has the same 5-user cap. Scopes: `user-follow-read`, `user-top-read`, `user-read-recently-played`, `user-library-read`. Since May 2026 `account_id` is the stable user identifier to link accounts [8] |

## Limits

- Rate limit: rolling 30 s window. The numbers are not published. Quota per developer account, 429 with `"reason": "QUOTA_EXCEEDED"` [1][3].
- Search `limit` max dropped from 50 to 10 [4].

## ToS / developer policy (Developer Terms v10 and Developer Policy, both effective 2025-05-15)

- **AI/ML**: "Do not use the Spotify Platform or any Spotify Content to train a machine learning or AI model or otherwise ingest Spotify Content into a machine learning or AI model." [9 §III] (also Developer Terms §IV [10])
- **Profiling / analysis**: "Do not analyze the Spotify Content or the Spotify Service for any purpose, including without limitation, creating new or derived listenership metrics, benchmarking, functionality, usage statistics, user metrics, or building profiles of users…" [9 §III]
- **Combining services**: "Do not create any product or service which is integrated with streams or content from another service." [9 §III]
- **Data transfer**: "Do not build an SDA that enables the transfer of data to another service, except for the purpose of enabling a user to transfer their personal data…" [9 §III]
- **Storage**: "you may not store, aggregate or create compilations or databases of Spotify Content, other than as strictly necessary to operate your SDA… Do not store Spotify Content indefinitely." Caching is limited to "temporary caching of: metadata and cover art" [10 §IV]
- **User data**: store "for as long as is necessary"; provide a disconnect mechanism; on disconnect "delete and no longer request or process any of that user's personal data" [9 §I]. Data Protection Appendix: delete within five days of disconnect [10 App. A].
- **Commercial**: licence is "for private personal use" [10 §III]. Non-Streaming SDAs may sell ads or access; Streaming SDAs may not [9 §IV].
- **Attribution**: attribute content to Spotify; metadata, cover art and previews "must be accompanied by a link back"; "metadata and cover art may only be used in connection with the underlying content" [9 §II].
- **Previews**: "may only be used to promote the underlying content", link back required, never "a standalone service" [9 §V].
- **Widgets** (Widget Terms v2.0, 2014): place them only on sites you control, unaltered, "may not be used for commercial purposes" (ads on the page are OK), and "You may not collect or store personal information about Spotify users" through a Widget [11].
- Law: California (fallback Sweden) [10 §IX].

## Red flags

- **The 5-user Development Mode cap is permanent for individuals. There is no route to public launch without a ≥250k-MAU company.**
- **Spotify-derived artist lists must not feed an LLM or ML model ("ingest… into a machine learning or AI model"). This rules out using Spotify data in the planned AI recommendations, MCP tools that pass Spotify data to an agent, and embeddings.**
- **"Building profiles of users" and "derived listenership metrics" are prohibited. Genre stats or taste profiles computed from Spotify top artists or history are a likely breach.**
- **"Integrated with streams or content from another service": a page that mixes Spotify embeds with Deezer/YouTube/Bandcamp players is arguably a breach. Show one provider per Artist view, or use the Spotify embed only.**
- **Storage: no indefinite storage of Spotify Content, and delete within 5 days of disconnect.**
- **Do not use unofficial Spotify APIs or scraping (e.g. web-player tokens). That breaches the Terms and is how developers get banned.**

## Verdict

- **Favourite-Artist sync: use with care, for the founder plus 4 friends only.** Read `/me/following` and `/me/top/artists`, map each artist to an MBID immediately (MusicBrainz url-rels or Wikidata P1902), and store the user's favourite **as a Stagepoi Artist (MBID + name)**, not Spotify metadata. Keep the raw Spotify payload out of the database and out of any AI pipeline. Delete on disconnect. Note: keeping derived favourites after the Spotify payload is gone is defensible but not settled by the Terms **[interpretation]**.
- **For more users: the GDPR data export upload route** (see `user-data-exports-and-gdpr.md`). It is not covered by the Developer Terms, because no Spotify Platform is used.
- **Previews: use with care.** The Spotify Embed by Spotify artist ID (from MusicBrainz/Wikidata), no API needed. Don't mix it with other providers' players on the same view.
- **Images and genres: avoid.** Images must stay "in connection with the underlying content", and genres are deprecated.

## Sources

1. Quota modes: https://developer.spotify.com/documentation/web-api/concepts/quota-modes (read 2026-11-28)
2. "Update on Developer Access and Platform Security", 2026-02-06: https://developer.spotify.com/blog/2026-02-06-update-on-developer-access-and-platform-security
3. "Web API quota updates for Development Mode", 2026-07-23: https://developer.spotify.com/blog/2026-07-23-web-api-quota-updates
4. Web API changelog February 2026: https://developer.spotify.com/documentation/web-api/references/changes/february-2026 and the migration guide https://developer.spotify.com/documentation/web-api/tutorials/february-2026-migration-guide
5. Get Artist reference: https://developer.spotify.com/documentation/web-api/reference/get-an-artist
6. "Introducing some changes to our Web API", 2024-11-27: https://developer.spotify.com/blog/2024-11-27-changes-to-the-web-api
7. Embeds: https://developer.spotify.com/documentation/embeds
8. Web API changelog May 2026: https://developer.spotify.com/documentation/web-api/references/changes/may-2026
9. Developer Policy (effective 2025-05-15): https://developer.spotify.com/policy
10. Developer Terms v10 (effective 2025-05-15): https://developer.spotify.com/terms
11. Widget Terms of Use v2.0: https://developer.spotify.com/documentation/embeds/terms
