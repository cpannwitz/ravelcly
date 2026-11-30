# Apple Music (MusicKit / Apple Music API)

Researched 2026-11-28.

## What it is / access model

- Apple Music API (REST) plus MusicKit JS (web) and MusicKit (iOS/Android). Needs an **Apple Developer Program membership: 99 USD per year**. Fee waivers exist only for nonprofits, educational institutions and government, not individuals [1].
- Auth: a developer token (JWT signed with a MusicKit key) plus a **Music User Token** per user [2].
- The PLA was read 2026-11-28; the terms index lists recent updates dated 2026-10-29 [3].

## Capabilities against our features

| Feature | Status |
|---|---|
| Favourite artists | `GET /v1/me/library/artists` ("Fetch all the library artists in alphabetical order"), "requires a music user token" [2]. These are the artists in the user's library. Apple Music has no "follow artist" concept in the API **[unverified]** |
| History / top | `recent/played`, `history/heavy-rotation` endpoints exist **[unverified, not re-read]** |
| Previews | song `previews` in catalogue responses **[unverified]**. Under the PLA, playback through MusicKit must offer full songs and standard controls [3 §3.3.6(D)] |
| Artist images / genres | artwork and `genreNames` in catalogue **[unverified]**, but see the restriction below |
| Tour/event data | none |
| Login | no "Sign in with Apple Music". MusicKit authorization gives a Music User Token (an active subscription is needed for library access **[unverified]**). "Sign in with Apple" is a separate service and gives no music data |

## Limits

- Rate limits are not published **[unverified]**.

## ToS (Apple Developer Program License Agreement §3.3.6(D) "MusicKit")

- Purpose: do not call MusicKit "for purposes unrelated to facilitating access to Your end users' Apple Music subscriptions" [3].
- **Monetisation**: "You agree not to require payment for or indirectly monetize access to the Apple Music service (e.g. in-app purchase, advertising, requesting user info)" [3].
- **Metadata use**: "album art and music-related text from the MusicKit API may not be used separately from music playback or managing playlists" [3].
- **User data**: "Metadata from users (such as playlists and favorites) may be used only to provide a service or function that is clearly disclosed to end users and that is directly relevant to the use of Your Application" [3].
- No sync with other content; MusicKit JS must be used unmodified and not re-hosted [3].
- **Apple Music Feed API** (§3.3.6(F)): previews only on promotional screens next to an Apple Music badge, "provided courtesy of Apple Music", "streamed only, and not downloaded, saved, cached" [3].

## Red flags

- **99 USD per year cost.**
- **"Album art and music-related text… may not be used separately from music playback": Apple artwork and genres cannot be used as Stagepoi's Artist images or genre data.**
- **Using favourites is allowed only for a "clearly disclosed" function "directly relevant" to the app, "as determined in Apple's sole discretion". Concert matching is probably fine. AI recommendations are uncertain.**

## Verdict

- **Favourite-Artist sync: use with care, later.** It is the cleanest of the big three on paper (no user cap), but it costs 99 USD per year and needs subscribers. Defer until a friend actually uses Apple Music.
- **Previews: use with care.** The Apple Music embed (embed.music.apple.com) via Wikidata P2850 **[embed terms not read]**.
- **Images and genres: avoid.**

## Sources

1. Apple Developer Program, what's included: https://developer.apple.com/programs/whats-included/
2. Apple Music API, Get All Library Artists: https://developer.apple.com/documentation/applemusicapi/get-all-library-artists
3. Apple Developer Program License Agreement, §3.3.6(D) MusicKit and (F) Apple Music Feed: https://developer.apple.com/support/terms/apple-developer-program-license-agreement/ (terms index: https://developer.apple.com/support/terms/)
