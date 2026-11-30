# Spotify (Web API, Embeds, GDPR export)

- **Status:** `live-only` (OAuth, ≤5 users; map to MBID, discard payload) · Embed: `link-only` with care · images/genres `avoid`
- **Last checked:** 2026-11-29 · **Recheck by:** 2027-05-29 (+6 months)

## What we use it for
Later: founder + 4 friends' followed/top artists (`/me/following`, `/me/top/artists`) in Development Mode; Spotify Embed by artist ID as a last-resort preview. Public users: the GDPR export upload ([user-data-exports-gdpr.md](user-data-exports-gdpr.md)).

## Allowed
- Development Mode: "Up to 5 authenticated Spotify users"; owner needs Premium ([quota modes](https://developer.spotify.com/documentation/web-api/concepts/quota-modes)).
- "temporary caching of: metadata and cover art" (Developer Terms §IV).
- Keyless embed (`open.spotify.com/embed/artist/<id>`), ID from Wikidata P1902 or a MusicBrainz rel.

## Forbidden / restricted
- AI/ML: "Do not use the Spotify Platform or any Spotify Content to train a machine learning or AI model or otherwise ingest Spotify Content into a machine learning or AI model." ([Policy](https://developer.spotify.com/policy) §III)
- "Do not analyze the Spotify Content ... creating new or derived listenership metrics ... or building profiles of users" (§III).
- "Do not create any product or service which is integrated with streams or content from another service." (§III)
- "you may not store, aggregate or create compilations or databases of Spotify Content ... Do not store Spotify Content indefinitely." ([Terms v10](https://developer.spotify.com/terms) §IV)
- On disconnect "delete and no longer request or process any of that user's personal data"; within five days (App. A).
- Licence "for private personal use" (§III). Extended Quota: organisations only, ≥250k MAU, so closed to Stagepoi.
- Widgets: only on sites you control, unaltered; "You may not use a Widget to locally cache any Spotify Content"; "You may not collect or store personal information about Spotify users" ([Widget Terms](https://developer.spotify.com/documentation/embeds/terms)).
- Unofficial APIs / web-player tokens / `sp_dc` cookie / bookmarklets or extensions reading open.spotify.com: never. User Guidelines (Terms of Use, last updated 2026-09-04): no "'crawling' or 'scraping', whether manually or by automated means… to view, access or collect information"; no "circumventing any technology used by Spotify"; no "providing your password to any other person" ([User Guidelines](https://www.spotify.com/us/legal/user-guidelines/)). Developer Terms §IV.2.d: no "obtaining access to user names, passwords, or other authentication credentials… other than through the means specifically provided for by the Spotify Platform".
- Other users' data: Development Mode lost `GET /users/{id}` and `GET /users/{id}/playlists` ("No replacement", 2026-02-11 / 2026-03-09); playlist `items` only "for playlists owned by the current user or playlists the user is a collaborator of"; `GET /me/following` is current-user, artists only. **So the "public profile + follow" trick and public playlist links read with client credentials give nothing; don't build them.** Terms §IV.2.d.i also bans tools that "collect information about Spotify users for any unauthorized purpose".
- "Sign in with Spotify" for login only: unlisted users can log in but every API call returns 403, so it is capped at 5 too.
- Someone else's client ID: "You may not sell, transfer, sublicense or otherwise disclose your account or Security Codes to any other party" (§VI.1). Never reuse an exporter's client ID.
- User Guidelines also ban "ingesting Spotify Content into a machine learning or AI model" (binds the user): run OCR on screenshots first and send only text names to an LLM.

## What we may store
- Stagepoi's own Favourite (MBID + name + source = spotify), not Spotify metadata. Spotify artist ID as an External Link (**open**, found via MusicBrainz/Wikidata). Raw payload: never stored, never sent to an LLM.

## Attribution / display
- Attribute to Spotify; metadata, cover art and previews "must be accompanied by a link back"; "only ... in connection with the underlying content" (§II). Spotify embed never on the same view as another provider's player.

## Open doubts / unverified
- Keeping derived favourites after the payload is gone "is defensible but not settled by the Terms".
- Embed playback behaviour (previews logged out) unverified.
- Client-credentials access to public playlist items inferred from the docs, not tested.

## Evidence
- [music-apis/spotify.md](../research/music-apis/spotify.md), [music-apis/embeds.md](../research/music-apis/embeds.md), [music-apis/import-routes.md](../research/music-apis/import-routes.md), [music-apis/import-routes-2.md](../research/music-apis/import-routes-2.md)
