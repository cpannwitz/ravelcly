# SoundCloud

Researched 2026-11-28.

## What it is / access model

- SoundCloud API (OAuth 2.1 + PKCE for user data, client credentials for public data) [1].
- **"You need a SoundCloud Artist Pro subscription to register API applications and receive credentials."** Registration is self-service (CLI pairing or the Your Apps form); no review step is described [2]. The Artist Pro price was not checked **[unverified]**.

## Capabilities against our features

| Feature | Status |
|---|---|
| Followed artists | `GET /me/followings` [3] (followed users; many are artists, some are friends) |
| Likes / history | `GET /me/likes/tracks`, `GET /me/recently-played/tracks` [3] |
| Embeds / previews | the oEmbed endpoint / Widget API for any public track URL [1]. **The widget and oEmbed need no API key** (verified by a live call on 2026-11-29, including for profile URLs; see `embeds.md`) |
| Images / genres | uploader avatars and track genre strings (free text) |
| Tour/event data | none |
| Login | "Connect with SoundCloud" (same app, Artist Pro needed by the developer) |

## Limits

- About 100 requests/minute per app, plus stricter caps: streams 1,500 per 24 h, search 3,000 per hour. Use the `X-Ratelimit-*` headers [4].
- Client-credentials tokens: 50 per 12 h per app and 30 per hour per IP [1].

## ToS (SoundCloud API Terms of Use, effective 2024-03-30)

- **AI**: User Content may not be used "to train or otherwise develop any artificial intelligence technology", and may not be used as input to AI tools [5 §03].
- **Storage**: "Your app must not include file-save functionality"; "session-based caching, but only to the extent reasonably necessary" [5 §05].
- **User data**: "You must not request access to more Personal Data than you actually need". On disconnect, delete the user's SoundCloud personal data within 7 days [5 §03].
- **Attribution**: credit the uploader and SoundCloud and link back [5 §08].
- **Commercial**: allowed for some purposes; in-app purchases that unlock content already on SoundCloud are not [5 §06].
- No aggregating streams from multiple users into "an on-demand listening service" [5 §03].

## Red flags

- **The developer must pay for Artist Pro just to get API keys.**
- **The AI-input ban covers User Content. Followings are user data rather than User Content, but keep SoundCloud-sourced data out of the LLM pipeline to be safe [interpretation].**

## Verdict

- **Favourite-Artist sync: avoid for now** (paid key; followings are noisy). Revisit if users ask.
- **Previews: use.** The SoundCloud widget via oEmbed for track URLs from MusicBrainz url-rels / Wikidata P3040. Good for small bands.

## Sources

1. SoundCloud API guide: https://developers.soundcloud.com/docs/api/guide
2. Get an API key: https://developers.soundcloud.com/docs/api/register-app
3. SoundCloud OpenAPI spec: https://developers.soundcloud.com/docs/api/explorer/api.json
4. Rate limits: https://developers.soundcloud.com/docs/api/rate-limits
5. SoundCloud API Terms of Use (effective 2024-03-30): https://developers.soundcloud.com/docs/api/terms-of-use
