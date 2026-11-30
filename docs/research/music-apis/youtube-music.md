# YouTube / YouTube Music

Researched 2026-11-28.

## What it is / access model

- **YouTube Music has no public API.** The YouTube Data API v3 (free via Google Cloud) covers YouTube itself. Default quota is "10,000 units per day", and a list call "usually costs 1 unit" [1].
- Reading a user's subscriptions needs OAuth with a YouTube scope. Google OAuth apps that are not verified are limited to "100 new users in total". Verification needs a privacy policy, a verified domain and a review [2].
- **Google Data Portability API** (EU DMA route): scopes `dataportability.youtube.subscriptions` (sensitive), `dataportability.youtube.music` ("your YouTube music library", sensitive), and `dataportability.myactivity.youtube` (restricted, needs a security assessment) [3]. Availability "depends on your users' location". It needs app verification, annual re-verification and billing enabled [4]. EEA-only scope **[unverified]**.

## Capabilities against our features

| Feature | Status |
|---|---|
| Followed artists | Channel subscriptions (`subscriptions.list mine=true`) include official artist channels. You must map channels to artists yourself (Wikidata P2397 YouTube channel ID) |
| YouTube Music library / history | Only through the Data Portability API (`youtube.music`, `myactivity.youtube`) [3] or the user's Google Takeout upload |
| Embeds | the YouTube IFrame player. The best coverage for small bands |
| Images / genres | none useful (channel thumbnails are the channel owner's) |
| Tour/event data | none via the API |
| Login | "Sign in with Google" plus the YouTube scope |

## ToS / developer policy (YouTube API Services Developer Policies)

- **Storage**: "After 30 calendar days, the API Client must either delete or refresh the stored data" (III.E.4.c). On revoke, "delete all Authorized Data" within 7 days (III.D.2.c) [5].
- **Unofficial access**: you must not "use any technology other than YouTube API Services to access or retrieve API Data" (III.I.14). "You must not use undocumented APIs without express permission." (III.D.7) [5]
- **Derived data**: you must not "access or use API Data to create new or derived data or metrics" (III.E.4.h) [5].
- **Combining**: "The API Client must not combine API Data from the different content owners." (III.E.2.b) [5]
- **Embeds**: no modification of the player (III.I.6), no background players (III.I.9); "must not charge users to watch content in an embedded YouTube player" (III.F.3.b) [5].
- Quota above default needs an "API Compliance Audit" (III.D.3) [5].

## Red flags

- **Unofficial YouTube Music libraries (e.g. `ytmusicapi`, which uses browser cookies) breach III.I.14 / III.D.7. Never use them.**
- **The 30-day storage rule and the "derived data or metrics" ban mean that subscriptions read via the Data API cannot be kept as permanent favourites without a monthly refresh [interpretation].**
- **Data Portability API restricted scopes need a paid third-party security assessment (CASA) [unverified cost].**

## Verdict

- **Favourite-Artist sync: avoid via the Data API. Use with care via a user-uploaded Google Takeout** (see `user-data-exports-and-gdpr.md`). The Data Portability API is a later option for EEA users once there is a domain and a privacy policy.
- **Previews: use.** The YouTube IFrame embed by video ID found via MusicBrainz url-rels / Wikidata, or by a user-pasted link. Avoid Data API search for this (search.list is capped at 100 calls/day [1]).

## Sources

1. YouTube Data API, getting started (quota): https://developers.google.com/youtube/v3/getting-started
2. Google Cloud, unverified apps: https://support.google.com/cloud/answer/7454865
3. Data Portability API scopes: https://developers.google.com/data-portability/user-guide/scopes
4. Data Portability API overview: https://developers.google.com/data-portability/user-guide/overview
5. YouTube API Services Developer Policies: https://developers.google.com/youtube/terms/developer-policies
