# Third-party library exporters (Exportify, TuneMyMusic, Soundiiz, stats.fm)

- **Status:** Exportify CSV upload: `allowed: open` (Stagepoi's own Favourites from a file the user brings) · TuneMyMusic file: same, with care · Soundiiz User API, stats.fm API, reusing any exporter's Spotify client ID: `avoid`
- **Last checked:** 2026-11-29 · **Recheck by:** 2027-05-29 (+6 months)

## What we use it for
An optional import route for Spotify users who don't want to wait for Spotify's Account-data export. The user exports a file at the third-party service with that service's own Spotify integration and uploads it to Stagepoi. None of these services offers an OAuth "connect" or partner API that would let Stagepoi read a user's library.

## Allowed
- **Exportify** (exportify.net, MIT): playlists, Liked Songs and `saved_albums.csv`, with "Artist Name(s)" and "Artist URI(s)" columns; "No data will be saved - the entire application runs in the browser" ([README](https://github.com/watsonbox/exportify)). It doesn't export followed artists.
- Spotify Developer Policy §III.9 allows an SDA "enabling a user to transfer their personal data, or the metadata of the user's playlists to another service" ([policy](https://developer.spotify.com/policy)). The exporter carries the Spotify obligations; Stagepoi receives the user's own file (GDPR rules as [user-data-exports-gdpr.md](user-data-exports-gdpr.md)) **[interpretation]**.
- **TuneMyMusic** reads Spotify "username, user private playlists, liked tracks, liked albums and liked artists" ([terms](https://www.tunemymusic.com/terms-of-use)); 500 free tracks, then paid ([homepage](https://www.tunemymusic.com/)). Whether artists can be exported to a file is **[unverified]**.
- **Soundiiz Playlist Import API** (`POST https://soundiiz.com/go/import-playlist`, no key, 1–200 tracks, link valid 24 h, 10 requests/min per IP) ([api](https://soundiiz.com/api)): an *outbound* option for later ("send my favourites to my streaming service"), not an import.

## Forbidden / restricted
- **Reusing another app's Spotify client ID**: "You may not sell, transfer, sublicense or otherwise disclose your account or Security Codes to any other party" (Developer Terms v10 §VI.1, [terms](https://developer.spotify.com/terms)). Self-hosting Exportify with our own client ID only reproduces the 5-user cap.
- **Soundiiz User API**: "personal API key"; "Access to the Soundiiz User API requires a Creator subscription"; `/v1/me/favorites/artists` returns "Soundiiz artists favorited by the authenticated user" ([docs](https://soundiiz.com/api/doc)). Users would have to pay and hand Stagepoi a full-account key. Don't ask for it. Soundiiz ToS (2021-11-23, PDF) not read.
- **stats.fm**: "provided for your personal, non-commercial use"; no "reverse engineer, circumvent or hack"; no "reproduce the Services… without our prior written approval" (§7, [terms](https://stats.fm/terms), last modified 2023-08-24). No public API, so its private endpoints are off-limits.
- **TuneMyMusic site materials**: "personal, non-commercial transitory viewing only"; no decompiling ([terms](https://www.tunemymusic.com/terms-of-use)). Never automate its UI for users.

## What we may store
- Stagepoi's own Favourite (MBID + name + source = `exportify` / `tunemymusic`) from the uploaded file. Parse it in the browser, keep only artist names and URIs, and drop track lists, timestamps and playlist names.

## Attribution / display
- None needed. Name the tool in the import guide and link to it.

## Open doubts / unverified
- Whether exportify.net's hosted Spotify client still has extended quota (if not, it works only for its owner's allowlist).
- TuneMyMusic artist file export; Soundiiz ToS contents; Spotlistr imports *into* Spotify, not relevant.

## Evidence
- [music-apis/import-routes-2.md](../research/music-apis/import-routes-2.md) §3
