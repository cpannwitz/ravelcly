# Favourite-Artist import routes, part 2: Spotify workarounds, exporters, one-click options

Researched 2026-11-29. Builds on [import-routes.md](import-routes.md), [spotify.md](spotify.md) and [user-data-exports-and-gdpr.md](user-data-exports-and-gdpr.md); it doesn't repeat them. **[unverified]** marks gaps, **[interpretation]** marks readings. This is not legal advice.

## TL;DR

- **There is no ToS-clean one-click Spotify import for a public app run by an individual in 2026.** Every Spotify read of another user's data needs that user's OAuth token in an app with quota, and individuals are capped at 5 users with no way up [1][2].
- **The "public profile + follow" trick doesn't work.** The Web API never exposed another user's followed artists (`GET /me/following` is "current user" only, `type=artist` only [3]). Since 2026-02-11 (new apps) / 2026-03-09 (existing apps), Development Mode has also lost `GET /users/{id}` and `GET /users/{id}/playlists` ("No replacement") [4]. Reading the profile page instead is scraping.
- **A pasted public Spotify playlist link doesn't work through the API either**: playlist `items` are "only available for playlists owned by the current user or playlists the user is a collaborator of" [4][5].
- **"Sign in with Spotify" for login only is capped too**: unlisted users "may be able to log into a development mode app", but their API calls get 403 [2], so not even `GET /me` works to identify them.
- **Real one-click routes exist for other services**: **Apple Music via MusicKit JS** (no documented user cap; 99 USD/year; the user needs a subscription) and **YouTube / YouTube Music via the Google Data Portability API**. Its subscriptions and music scopes are *sensitive*, not restricted, so no CASA security assessment is needed. Users can grant 30- or 180-day recurring access, with an export every 24 h [6][7]. This corrects import-routes.md, which called these scopes restricted.
- **For Spotify users, the least-friction legitimate routes**: (1) share or paste artist links (Android PWA share target), (2) screenshots read by **on-device OCR first**, (3) ListenBrainz, which holds its own Spotify integration, (4) the Spotify Account-data upload, deep-linked, (5) an Exportify CSV.
- **Never**: the `sp_dc` cookie or the web-player API, bookmarklets or extensions that read open.spotify.com, reusing another app's client ID, the stats.fm private API, or asking users for a Soundiiz API key.

## Ranking (public users; replaces the ranking in import-routes.md)

| # | Route | Clicks / wait | Legal status | Notes |
|---|---|---|---|---|
| 1 | **Paste or share artist links** (PWA Web Share Target on Android; paste on iOS) | 1 tap per link, instant | **very low** | Spotify share sheet → Stagepoi. `spotify.link` short links → resolve → MusicBrainz URL lookup. Share Target: Chrome Android 76+, Samsung Internet 12+; **not Safari iOS, not Firefox** [8] |
| 2 | **Screenshot → on-device OCR → name matching** | 1 share or upload, instant | **low** (OCR) / **low-medium** (vision LLM on the raw image) | Spotify User Guidelines ban "ingesting Spotify Content into a machine learning or AI model" [9]. That binds the user, but avoid it: OCR in the browser, discard the image, send text names only. Wrapped share cards work the same way |
| 3 | **ListenBrainz username** | LB signup + "Connect Spotify" once, then continuous | **low** | LB's Spotify app has quota; Stagepoi reads MetaBrainz data. Listens only, not follows (see `listenbrainz.md`) |
| 4 | **Apple Music (MusicKit JS + `GET /v1/me/library/artists`)** | 1 click (Apple sign-in) | **low**, costs 99 USD/year | Needs a Music User Token for "data specific to an Apple Music subscriber" [10]. Developer token JWT, ES256, max 6 months [11]. No user cap found **[unverified: none documented]**. PLA §3.3.6(D) limits (see `apple-music.md`) |
| 5 | **YouTube / YT Music via Data Portability API** | 1 OAuth consent, recurring up to 180 days | **low**, medium setup | Scopes `dataportability.youtube.subscriptions`, `dataportability.youtube.music` are **Sensitive** [6]. Needs Google app verification, billing enabled [12], EEA/UK/CH users only, 18+ [7][13]. Cost of billing **[unverified]** |
| 6 | **Spotify Account-data upload** (deep link `https://www.spotify.com/account/privacy/`) | request + wait + upload | **low** | `YourLibrary.json` lists saved artists [14]. Spotify gives no delivery time; GDPR Art. 12(3) allows one month; about 5 days per a third-party blog (2026-10) **[unverified]** |
| 7 | **Exportify CSV** (exportify.net) | OAuth at Exportify + download + upload, minutes | **low** | Exports playlists, Liked Songs and saved albums with "Artist Name(s)" and "Artist URI(s)"; **not followed artists**. Runs in the browser, MIT [15]. Whether its hosted client still has quota **[unverified]** |
| 8 | **TuneMyMusic "upload file / export"** | OAuth at TMM + export | **low** | TMM reads "liked artists" from Spotify [16]; 500 free tracks, then paid [17]. Whether artists export to a file **[unverified]** |
| 9 | **Spotify OAuth (Development Mode)** | 1 click | **low, for ≤5 allowlisted users** | founder + 4 friends only |
| 10 | **CSV** | power users | **very low** | unchanged |
| ✗ | Public profile + follow trick | – | **avoid**: data not exposed; scraping otherwise | see §1 |
| ✗ | Public playlist via client credentials | – | **avoid**: no `items` | see §2 |
| ✗ | `sp_dc` cookie, web-player API, bookmarklet, extension | – | **forbidden**; security risk | see §6 |
| ✗ | Reusing an exporter's client ID, the stats.fm API, a Soundiiz user key | – | **avoid** | see §3 |

## 1. "Public profile + follow" via Stagepoi's own Spotify account

- **What the API exposes about other users today**: in Development Mode, nothing. The February 2026 migration guide lists `GET /users/{user_id}` → "No replacement - use GET /me for current user" and `GET /users/{id}/playlists` → "No replacement - use `GET /me/playlists` for current user" [4]. The March 2026 changelog reverted only `external_ids` on albums and tracks [18]. `PUT /me/following` moved to `PUT /me/library` [4].
- **Followed artists of others: never exposed.** `GET /me/following` returns "the current user's followed artists", and "currently only `artist` is supported" [3]. Following a user grants no read access; it only adds them to Stagepoi's own follow list.
- **November 2024** (2024-11-27): new apps lost related artists, recommendations, audio features, featured and category playlists, and 30 s previews in multi-get responses [19] (details in `spotify.md`). It didn't change user endpoints.
- **Circumvention.** The Terms have no clause that literally says "don't circumvent the user cap", but the Policy says "Spotify may use quotas and restrictions to ensure that the Spotify Platform is accessed and used as intended… Your access to the Spotify Platform may be revoked if the review process indicates…" (§VII) [20]. The Terms ban "using any robot, spider, site search/retrieval application, or other tool to retrieve, duplicate, or index any portion of the Spotify Service or Spotify Content (which includes playlist data) or collect information about Spotify users for any unauthorized purpose" (§IV.2.d.i), and "Do not facilitate unauthorized access to the Spotify Service or Spotify Content, including enabling access to… in violation of the Developer Agreement" [21]. One token reading many users' data, without their OAuth consent through Spotify, would be "collect[ing] information about Spotify users for any unauthorized purpose" **[interpretation]**. Following accounts to gather data also comes close to the ban on manipulating "follow counts" (Policy §II) [20].
- **Verdict: avoid.** It yields nothing via the API, and the web profile page route is scraping (§6).

## 2. Public playlist link read with client credentials

- `GET /playlists/{id}` remains, but "other playlists will only provide metadata (not the contents of the playlist)" (Feb 2026 changelog) [4]. The reference says `items` is "only available for playlists owned by the current user or playlists the user is a collaborator of" [5]. With client credentials there is no current user, so no items **[interpretation; not tested]**. Spotify-owned editorial playlists were already blocked since 2024-11 [19].
- **Verdict: avoid for import.** A pasted **artist** link still works without the API (MusicBrainz URL lookup). Spotify oEmbed (`open.spotify.com/oembed`) can give a title for a shared link; it is part of the Spotify Platform, so live-only **[unverified: oEmbed terms not re-read]**.

## 3. Third-party exporters and integration options (coordinator scope (a), (b))

| Service | Official partner / third-party API? | What a user can export | Terms on use | Verdict |
|---|---|---|---|---|
| **Exportify** (exportify.net, github.com/watsonbox/exportify) | No API; open source (MIT). Self-hosting takes "your own Spotify application" via `?app_client_id=` [15] | Playlists + Liked Songs CSV (track rows with "Artist Name(s)", "Artist URI(s)"); `saved_albums.csv`; no followed artists [15] | Client-side: "No data will be saved - the entire application runs in the browser" [15]. Spotify Policy §III.9 allows "enabling a user to transfer their personal data, or the metadata of the user's playlists to another service" [20] | **Use as an optional route** (parse its CSV). Self-hosting under our client ID = the same 5-user cap |
| **TuneMyMusic** | **No public or partner API found** (homepage, ToS; `/api` returns 404). The homepage asks streaming services for a transfer API | Spotify "username, user private playlists, liked tracks, liked albums and liked artists" are read [16]; transfer reports as CSV [17]; file export of artists **[unverified]** | Site materials licensed "for personal, non-commercial transitory viewing only"; no decompiling [16] | **With care**: a manual route; no integration possible |
| **Soundiiz** | **Playlist Import API** (`POST /go/import-playlist`, no key, 10 req/min/IP) is *inbound*: it turns a track list into an import link for a streaming service. **User API** (beta): a "personal API key" for the user's own Soundiiz account; "requires a Creator subscription"; `/v1/me/favorites/artists` returns "Soundiiz artists favorited by the authenticated user" [22] | via the Soundiiz UI | ToS last modified 2021-11-23 (PDF, not read) [23] | **Avoid for import** (no OAuth for third parties; the user would have to pay and hand over a full-account key). **Possible later for export**: "add my Stagepoi favourites to Spotify" via the Playlist Import API |
| **stats.fm** | No documented public API in the terms | in-app stats only | "provided for your personal, non-commercial use"; no "reverse engineer, circumvent or hack"; no "reproduce the Services… without our prior written approval" (§7) [24] | **Avoid** (no route; its private API would breach §7) |
| **Spotlistr** | none | converts text/links *into* Spotify playlists ("Export to Spotify", "Import from Spotify") [25] | not read | **Not relevant** |

**Reusing an exporter's approach (scope (b))**:
- *Reusing someone else's client ID*: the Terms say "You may not sell, transfer, sublicense or otherwise disclose your account or Security Codes to any other party" and "You must use a separate Security Code for each SDA" (§VI.1) [21]. Using another app's client ID makes Stagepoi an unauthorised user of that ID. Redirect URIs are bound to the owner's registration anyway. **Forbidden.**
- *Embedding Exportify in an iframe or as a widget*: Exportify's OAuth runs on exportify.net, so the CSV lands in the user's browser there; Stagepoi still needs an upload step. No legal problem, but no gain.

## 4. Google Data Portability API (DMA Art. 6(9))

- **Access types**: users choose "one-time access to their data or time-based access for 30 or 180 days"; with time-based access, "you can export resources every 24 hours until the consent expires"; renewal is possible up to 90 days before expiry [7].
- **Scopes**: `dataportability.youtube.subscriptions` and `dataportability.youtube.music` ("your uploaded YouTube music tracks and your YouTube music library") are **Sensitive**; only `youtube.channel` and `youtube.private_videos` are Restricted [6]. CASA is "required for apps accessing Restricted Scopes" [26]. **So Stagepoi needs OAuth verification (privacy policy, demo video of the consent flow, domain), not a paid security assessment.**
- **Use case**: features "that have the primary purpose of allowing users to move" data; "Limit the use of data to providing or improving the appropriate use case or features"; transfers are banned except for listed cases [26]. Consent screens need a clear call to action such as "Import from Google" [27]. Importing subscriptions to show concerts fits "copy user data to another service" **[interpretation]**.
- **Setup**: "create a new project, enable billing" [12]. Whether calls are charged is not stated **[unverified]**. Available in EEA countries plus UK and Switzerland per Google's help page [13]; "does not support access by accounts of users under 18" [28]. GA since 2024-03-06 [13].
- **Output**: same schema as Takeout: subscriptions (Channel ID/URL/Title), music library songs (Artist Name) (see import-routes.md [7] there). Map channels via Wikidata P2397.
- **Verdict: use when public** (phase 2). It is the only ToS-clean, recurring, one-click route for a big platform. Re-verification is annual [28].

## 5. Apple Music (MusicKit JS)

- Requires Apple Developer Program membership (99 USD/year), a MusicKit identifier and a private key; a developer token ES256 JWT, `exp` ≤ 15777000 s (6 months), recommended `origin` claim for web clients [11].
- The Music User Token is managed by MusicKit JS; it is needed "for any requests for data specific to an Apple Music subscriber, such as to fetch content from the user's library" [10]. `GET /v1/me/library/artists` "requires a music user token" [10].
- **No user cap found** in the docs read **[unverified]**. Data-use limits (PLA §3.3.6(D): no monetising Apple Music access; user metadata only for a "clearly disclosed" and "directly relevant" function) are in `apple-music.md`.
- **Verdict: later, with care**, once enough users are on Apple Music to justify 99 USD/year. The flow is genuinely one-click.

## 6. Unofficial routes: plain status

| Route | Spotify clause | Security | Verdict |
|---|---|---|---|
| `sp_dc` cookie / web-player token / private API | User Guidelines: no "'crawling' or 'scraping', whether manually or by automated means, or otherwise using any automated means (including bots, scrapers, and spiders), to view, access or collect information"; no "circumventing any technology used by Spotify"; no "providing your password to any other person or using any other person's username and password" [9]. Developer Terms: no "requesting, collecting, soliciting or otherwise obtaining access to user names, passwords, or other authentication credentials… other than through the means specifically provided for by the Spotify Platform" (§IV.2.d) and no "reverse-engineering" (§IV.2.a.ii) [21] | `sp_dc` is a full-account session credential; storing it makes Stagepoi a high-value target and would breach GDPR Art. 32 expectations **[interpretation]** | **Forbidden** |
| Scraping open.spotify.com profile pages | same scraping clause [9]; Terms §IV.2.d.i [21] | – | **Forbidden** (also VISION.md: no scraping of big platforms) |
| Bookmarklet / browser extension reading the user's own web player DOM | The user runs it, but "manually or by automated means… to… collect information" is banned [9]. Stagepoi distributing it would induce a breach **[interpretation]** | runs with the user's session; a supply-chain risk | **Avoid** |
| Running a script in the user's logged-in session that calls internal endpoints | as above plus "circumventing any technology" [9] | as above | **Forbidden** |

Spotify Terms of Use "Last Updated: September 4, 2026"; the User Guidelines are part of them ("You agree to abide by the Spotify User Guidelines") [9].

## 7. Other legitimate options (coordinator scope (c))

- **PWA Web Share Target**: manifest `share_target` with `method: POST`, `enctype: multipart/form-data` and a `files` entry accepts images; the PWA must be installed. MDN marks it Experimental and not Baseline [29]. Support per MDN browser-compat-data 8.1.11 (2026-11-26): Chrome Android 76, Samsung Internet 12, Chrome/Edge desktop 89; **Safari, Safari iOS, Firefox: no** [8]. On iPhone, fall back to "Copy link" + paste, or the photo picker.
- **Spotify share sheet**: shares a link (artist, playlist, track); one artist per share. Artist links → MusicBrainz URL lookup, no Spotify API.
- **Deep link to the Spotify download page**: `https://www.spotify.com/account/privacy/` [14]. Show a short guide: "Account data only" (not the extended history, which takes longer and holds IPs).
- **Spotify Wrapped / share cards**: images of top artists → route 2 (OCR). Seasonal (December).
- **Discord, Instagram, other integrations**: these show now-playing only; no artist lists **[not researched in depth]**.
- **Spotify desktop "copy links" of many selected tracks** and pasting them: gives track URLs, which need the Spotify API to map to artists. Not useful for the public **[unverified]**.

## Red flags

- **No public one-click Spotify import exists. Don't build the follow trick, a cookie importer or an extension.**
- **Vision-LLM on raw Spotify screenshots conflicts with the User Guidelines' AI-ingestion clause (binding the user). Use OCR first and send names only.**
- **Sign in with Spotify is not a way around the cap: unlisted users get 403 on every call.**
- **Data Portability API: EEA/UK/CH and 18+ only; billing must be enabled; annual re-verification.**
- **Exportify's hosted quota status is unknown. Treat it as optional and parse its CSV defensively.**

## Sources (read 2026-11-29 unless noted)

1. Spotify quota modes: https://developer.spotify.com/documentation/web-api/concepts/quota-modes
2. same page: "Up to 5 authenticated Spotify users"; unlisted users "may be able to log into a development mode app without having been allowlisted", but API calls return 403
3. Get Followed Artists: https://developer.spotify.com/documentation/web-api/reference/get-followed
4. February 2026 migration guide: https://developer.spotify.com/documentation/web-api/tutorials/february-2026-migration-guide and changelog https://developer.spotify.com/documentation/web-api/references/changes/february-2026
5. Get Playlist: https://developer.spotify.com/documentation/web-api/reference/get-playlist
6. Data Portability API scopes: https://developers.google.com/data-portability/user-guide/scopes
7. Data Portability API introduction: https://developers.google.com/data-portability/user-guide/introduction
8. MDN browser-compat-data 8.1.11, `manifests.webapp.share_target` (via unpkg `@mdn/browser-compat-data`)
9. Spotify Terms of Use (Last Updated 2026-09-04): https://www.spotify.com/us/legal/end-user-agreement/ and User Guidelines: https://www.spotify.com/us/legal/user-guidelines/
10. Apple, User Authentication for MusicKit; Get All Library Artists: https://developer.apple.com/documentation/applemusicapi/user-authentication-for-musickit, https://developer.apple.com/documentation/applemusicapi/get-all-library-artists
11. Apple, Generating developer tokens: https://developer.apple.com/documentation/applemusicapi/generating-developer-tokens
12. Data Portability API setup: https://developers.google.com/data-portability/user-guide/setup
13. Google Account Help, share a copy of your data with a third party (country list): https://support.google.com/accounts/answer/14452558 (via search snippets) and release notes https://developers.google.com/data-portability/docs/release-notes
14. Spotify, data rights and privacy settings: https://support.spotify.com/us/article/data-rights-and-privacy-settings/; Understanding my data: https://support.spotify.com/us/article/understanding-my-data/; GDPR Art. 15 information: https://www.spotify.com/legal/gdpr-article-15-information
15. Exportify README: https://github.com/watsonbox/exportify
16. TuneMyMusic Terms of Use: https://www.tunemymusic.com/terms-of-use
17. TuneMyMusic homepage (FAQ): https://www.tunemymusic.com/
18. March 2026 changelog: https://developer.spotify.com/documentation/web-api/references/changes/march-2026
19. Spotify blog 2024-11-27: https://developer.spotify.com/blog/2024-11-27-changes-to-the-web-api (read 2026-11-28 for spotify.md)
20. Spotify Developer Policy (effective 2025-05-15): https://developer.spotify.com/policy
21. Spotify Developer Terms v10 (effective 2025-05-15): https://developer.spotify.com/terms
22. Soundiiz MCP and API page: https://soundiiz.com/api; User API docs: https://soundiiz.com/api/doc
23. Soundiiz Terms & Policies: https://soundiiz.com/terms
24. stats.fm Terms of Use (last modified 2023-08-24): https://stats.fm/terms
25. Spotlistr homepage: https://spotlistr.com/
26. Data Portability API user data and developer policy: https://developers.google.com/data-portability/policy
27. Google Cloud Help, Data Portability apps: https://support.google.com/cloud/answer/14659903
28. Data Portability API overview: https://developers.google.com/data-portability/user-guide/overview
29. MDN, `share_target`: https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest/Reference/share_target
