# TIDAL

Researched 2026-11-28. Developer docs are a JavaScript app. I read the page content from the bundled doc chunks on developer.tidal.com and the published OpenAPI spec (v1.10.277).

## What it is / access model

- TIDAL API v2 (JSON:API) at `openapi.tidal.com/v2`. Free, self-service: log in with any TIDAL account and accept the Developer Terms. Max 10 apps per developer account [1].
- Auth: client credentials (catalogue) or Authorization Code + PKCE (user data) [2].
- Access tiers per client: `THIRD_PARTY` → `THIRD_PARTY_PROD` → `PARTNER` → `INTERNAL`. New apps are "in development, with applicable quota limits and use restrictions". **Production Mode** needs formal approval, including a review of "Your Offering's source code" [3 §IV].

## Capabilities against our features

| Feature | Status |
|---|---|
| Favourite (collected) artists | `GET /userCollectionArtists/{id}/relationships/items`, tier `THIRD_PARTY`, scopes `collection.read` or `r_usr` [2]. Community reports from 2026 show 404s on collection endpoints even with the scope enabled **[unverified]** [4] |
| Listening history | no endpoint found in the spec |
| Recommendations / similar | `artists/{id}/relationships/similarArtists` is `THIRD_PARTY`; user recommendation blocks are `INTERNAL` [2] |
| Artist images | `artists/{id}/relationships/profileArt`, `THIRD_PARTY` [2] |
| Genres | no genre attribute on Artist (attributes: name, popularity, externalLinks, handle…) [2] |
| Biography | `artistBiographies` is `INTERNAL` [2] |
| Embeds / previews | TIDAL Embeds via the Embed Generator, which is bound to the Developer Terms. Non-subscribers hear "up to 30-second Playbacks" [5] |
| Tour/event data | none |
| Login | "Login with TIDAL" through PKCE. Scopes: `collection.read`, `user.read`, `playlists.read`, `recommendations.read`, `search.read`, `entitlements.read`, `playback`… [2] |

## Limits

- Rate limits are not published in the docs I could read **[unverified]**. Some reports say refresh tokens are missing and tokens last about 4 h **[unverified]** [4].

## ToS / developer policy (Developer Terms v3.0 and Developer Guidelines v3.0, both "as of May 6, 2024")

- **Non-commercial only**: "You may use the Developer Tools for the sole purpose of developing and distributing non-commercial applications, websites or services" [3].
- **AI**: you may not "create an offering that utilizes TIDAL content for any purpose in connection with any artificial intelligence or machine intelligence technologies" nor "use TIDAL content with artificial intelligence services or tools" [3].
- **Storage**: you may not "store, aggregate or create compilations or databases of TIDAL Content, other than as strictly necessary… you may not create stored databases or other compilations of data… Do not store TIDAL Content indefinitely." [3]
- **User data**: Guidelines §III list as prohibited: "Applications that scrape or store end user data" [6].
- **Combining**: prohibited: "Integrating TIDAL content with content or streams from another service" and "Enabling the transfer of data to another service" [6 §III].
- **Analysis**: prohibited: "Analyzing TIDAL content or the TIDAL Service in any manner or for any purpose, including development of listenership segments or metrics…" [6 §III]
- **Branding**: "Your Offering must include TIDAL branding together with a link back to the TIDAL Service." Give "equal prominence to all TIDAL Content" [6 §II].
- **Personal data**: Annex 1 (Data Sharing Addendum, SCCs). You are an independent controller under GDPR [3].
- Law: New York. TIDAL may terminate "at any time for any reason" [3].

## Red flags

- **"Applications that scrape or store end user data" are prohibited. Storing a user's TIDAL favourites is exactly what favourite-Artist sync does.**
- **Any AI use of TIDAL content is prohibited, including the planned AI recommendations and MCP/agent access.**
- **Production Mode review includes source-code review and is tied to the "specific use case presented".**
- **Non-commercial only, so a later paid tier would breach the terms.**

## Verdict

- **Favourite-Artist sync: avoid.** It conflicts with the "store end user data" ban. At most, a one-shot, user-initiated import that reads the collection, maps it to MBIDs, and keeps nothing from TIDAL is a grey zone. Get TIDAL's written OK first.
- **Previews: use with care.** The TIDAL Embed only, alone on the view (no mixing with other services' players).
- **Images and genres: avoid.**

## Sources

1. Manage apps (dashboard docs), developer.tidal.com/documentation/api-sdk/api-sdk-manage-apps (read 2026-11-28)
2. TIDAL API OpenAPI spec v1.10.277: https://tidal-music.github.io/tidal-api-reference/tidal-api-oas.json
3. TIDAL Developer Terms v3.0 (as of 2024-05-06): https://developer.tidal.com/documentation/guidelines/guidelines-developer-terms
4. tidal-music GitHub discussions (#78, #84, #90) and tidal-sdk-web issue #681: https://github.com/orgs/tidal-music/discussions
5. Guidelines changelog (Design Guidelines v3.0 on Playbacks): https://developer.tidal.com/documentation/guidelines/guidelines-changelog
6. TIDAL Developer Guidelines v3.0: https://developer.tidal.com/documentation/guidelines/guidelines-developer-guidelines
