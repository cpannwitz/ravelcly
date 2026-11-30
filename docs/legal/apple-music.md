# Apple Music (MusicKit / Apple Music API / Marketing Tools embeds)

- **Status:** `link-only` for now; library sync via MusicKit JS: `allowed: open` for Stagepoi's own Favourites once the 99 USD/year is justified (images/genres `avoid`)
- **Last checked:** 2026-11-29 · **Recheck by:** 2027-05-29 (+6 months)

## What we use it for
Link-outs (Wikidata P2850); possibly the Apple Music embed as last streaming fallback; library-artist sync only once a friend uses Apple Music.

## Allowed
- Links to Apple Music artist pages. Embed from Marketing Tools "with care"; prefer a link-out until the terms are found.

## Forbidden / restricted
- Needs Apple Developer Program, 99 USD/year; developer token ES256 JWT, `exp` max 15777000 s (6 months), `origin` claim recommended for web ([Generating developer tokens](https://developer.apple.com/documentation/applemusicapi/generating-developer-tokens), checked 2026-11-29).
- Library endpoints (`GET /v1/me/library/artists`) need a Music User Token, which MusicKit JS obtains; it is for "data specific to an Apple Music subscriber" ([User Authentication for MusicKit](https://developer.apple.com/documentation/applemusicapi/user-authentication-for-musickit)). Non-subscribers can't be imported. No user cap found **[unverified]**.
- [PLA](https://developer.apple.com/support/terms/apple-developer-program-license-agreement/) §3.3.6(D): "You agree not to require payment for or indirectly monetize access to the Apple Music service"; "album art and music-related text from the MusicKit API may not be used separately from music playback or managing playlists"; user metadata "may be used only to provide a service or function that is clearly disclosed to end users and that is directly relevant".
- Feed API §3.3.6(F): previews "streamed only, and not downloaded, saved, cached".
- Identity Guidelines forbid a lockup when "badges from other music services appear".

## What we may store
- Apple Music artist ID/URL (**open**). Later, from sync: Stagepoi's own Favourite (MBID + name + source).

## Attribution / display
- Unaltered badges per Identity Guidelines.

## Open doubts / unverified
- Embed licence not found. AI recommendations from favourites "uncertain". Rate limits unpublished.

## Evidence
- [music-apis/apple-music.md](../research/music-apis/apple-music.md), [music-apis/import-routes-2.md](../research/music-apis/import-routes-2.md) §5, [music-apis/embeds.md](../research/music-apis/embeds.md)
