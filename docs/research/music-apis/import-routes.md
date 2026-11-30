# Favourite-Artist import routes that avoid restricted APIs

Researched 2026-11-29. This builds on `user-data-exports-and-gdpr.md` (export legality, GDPR minimisation, special categories) and the provider files; it doesn't repeat them. **[unverified]** marks gaps and **[interpretation]** marks readings. This is not legal advice.

## TL;DR

- **Last.fm verified: yes, it changed.** On **2026-11-18** Last.fm announced that "From the 1st December, holding a Last.fm API key will require a Last.fm Pro subscription" [1]. On **2026-11-26** it softened this: scrobbling and auth methods stay free, but "if you want to use any API methods other than the above… a Pro account will be required" [2]. That includes `user.getTopArtists`. Last.fm also says "Pro covers personal use, so you'll need a commercial or research licence instead" for other projects [1]. **The Last.fm username route is downgraded to founder-only (personal use, with Pro). For the public, avoid it unless partners@last.fm grants a licence.**
- **Recommended import flow** (one "Import your artists" screen, all routes ending in MBIDs):
  1. **Paste or screenshot**: paste names or artist links, or drop screenshots of a follow list. Links resolve through the MusicBrainz URL lookup; names and screenshots go through the LLM extractor, then MBID matching. Results appear instantly, and the user reviews them before saving.
  2. **Upload an export file**: Spotify "Account data" (`YourLibrary`), Google Takeout (YouTube subscriptions, YouTube Music library), Apple and Deezer exports. The file is parsed in the browser and only artist names, URIs and IDs leave the device.
  3. **ListenBrainz username**: for an ongoing sync. Users connect Spotify, or import Spotify / Last.fm history, *into ListenBrainz*, and Stagepoi reads their top artists.
  4. **CSV**: `name[,url|mbid]`, as an always-available fallback.
- **Legal basis for uploads**: the providers' **developer** terms don't apply, because no API, client ID or platform is used. GDPR **Art. 20 is a duty of the *sending* controller.** Stagepoi is the *receiving* controller and must keep only what is relevant and delete the rest (WP242 rev.01) [3]. Art. 20 doesn't give Stagepoi any rights; it simply means the user lawfully has the file. Processing it rests on Stagepoi's own Art. 6 basis (contract or consent).

## Ranking

> **Superseded 2026-11-29 by [import-routes-2.md](import-routes-2.md#ranking-public-users-replaces-the-ranking-in-import-routesmd)**, which adds Apple MusicKit, the Data Portability API (its YouTube scopes are *sensitive*, not restricted), Exportify, PWA share and OCR-first screenshots, and rules out the Spotify follow trick, playlist links and cookie routes. The table below is kept for its notes.

| # | Route | UX | Legal risk | Notes |
|---|---|---|---|---|
| 1 | **Paste artist links / names** | ★★★★ instant | **very low** | Links: MusicBrainz `ws/2/url?resource=…&inc=artist-rels` maps a Spotify, Bandcamp or SoundCloud artist URL straight to an MBID, with up to 100 URLs per query [4]. **No provider API is involved** |
| 2 | **Screenshot → LLM** | ★★★★ instant, mobile-friendly | **low** | The user's own screen and their own personal data. See below. **Update 2026-11-29: OCR on-device first, send text only** (Spotify User Guidelines' AI-ingestion clause; import-routes-2.md) |
| 3 | **Spotify Account data upload** | ★★ wait for Spotify, then one upload | **low** | `YourLibrary` lists saved artists with names and URIs. "Follow" holds counts only [5]. Delivery time is not stated on the Spotify page **[unverified]** |
| 4 | **ListenBrainz username** | ★★★ continuous, but needs an LB account | **low** | Open, MBID-native, non-profit. See `listenbrainz.md` |
| 5 | **Google Takeout (YouTube / YT Music)** | ★★ Takeout UI, wait from minutes to days [6] | **low** | `subscriptions` CSV: Channel ID, Channel URL, Channel Title. `music library songs` CSV: Song Title, Album Title, **Artist Name**, Duration [7]. Map channel IDs through Wikidata P2397 to MBIDs. Users report the subscriptions file is sometimes missing **[third-party reports]** |
| 6 | **Apple data export** (privacy.apple.com) | ★ slow, files hard to find | **low** | App usage information comes "as spreadsheets or files in .json, .csv, or .pdf formats", with 14 days to download [8]. Apple Music file names (e.g. play-history CSVs under "Apple Music Activity") come only from third-party guides **[unverified]** |
| 7 | **Deezer personal data export** | ★ about 7 days | **low** | Account → Personal data, with a download link after about 7 days, valid for 30 days [9]. Format and whether favourite artists are included are not stated; a community post says Excel **[unverified]** |
| 8 | **TIDAL Art. 15/20 request** | ★ email, up to a month | **low** | The privacy notice lists "TIDAL users or artists you follow" under account data and grants portability on a consent or contract basis [10]. There is no self-service export **[unverified]** |
| 9 | **CSV** | ★★ for power users | **very low** | `name[,url|mbid]`. OPML is for feeds, not artists, so skip it (unchanged) |
| 10 | **Last.fm username** | ★★★★ | **high for a public app from 2026-12-01** | It needs a Pro-holding key owner, and "Pro covers personal use" only [1][2]. ToS §2.7 written approval was already required (see `lastfm.md`) |
| ✗ | **Public profile links read by us** (Spotify profile, Bandcamp fan page, SoundCloud followings, Last.fm profile HTML) | | **avoid** | These need a restricted API (Spotify's 5-user cap; SoundCloud requires Artist Pro) or scraping a big platform (VISION.md rules it out). Exception: a ListenBrainz username |
| 5b | **Google Data Portability API** (the API counterpart to Takeout) | ★★★★ OAuth, no file, recurring 30/180 days | **low, medium effort** | Corrected 2026-11-29: `youtube.subscriptions` and `youtube.music` are *sensitive* scopes, so OAuth verification but no CASA security assessment; billing enabled, yearly re-verification [11]. Use when public (see import-routes-2.md §4) |

## Route details

### Screenshot or copy-paste parsed by an LLM

- **What**: the user drops one or more screenshots (e.g. Spotify → Your Library → Artists, the YouTube Music library, a festival app) or pastes copied text. A vision LLM extracts artist names, MusicBrainz matching follows, and the user confirms each match.
- **Legal status** **[interpretation]**:
  - The screenshot shows the user's own data, which they lawfully have. No provider API, credential or automated access by Stagepoi is involved, so developer terms and anti-scraping clauses don't reach it. The provider's consumer terms bind the user, and a user taking a screenshot of their own screen is ordinary use.
  - The screenshot may contain the provider's UI, artwork and other people's names (friends, playlists). Process it transiently, **delete the image right after extraction**, and keep only matched MBIDs. This is GDPR Art. 5(1)(c) minimisation; WP242 makes the receiving controller delete what isn't needed [3].
  - The LLM provider is a **processor**: it needs a DPA, EU or SCC transfer terms, and no training on inputs (as in `user-data-exports-and-gdpr.md`).
  - For Spotify, the developer-terms ban on feeding "Spotify Content" to ML models applies to content obtained through the Spotify Platform. A user's screenshot is not that **[interpretation; the residual risk is low but not zero, so don't keep the images]**.
- **UX**: the fastest route to "my 200 artists" on a phone. Show a review list with confidence scores and require one tap to confirm.

### Export uploads: which file holds what

| Provider | How the user gets it | Artist-bearing content | Format |
|---|---|---|---|
| Spotify, Account data | spotify.com/account/privacy → "Download your data" [12] | **Your Library**: saved artists (names + URIs). Streaming history covers the past year [5] | ZIP of JSON + "Read Me First" [12] |
| Spotify, Extended streaming history | same page | lifetime streams: track, artist, album, URI, plus **IP address, user agent, country** [5] | JSON. Delivery "up to 30 days" per third-party sources **[unverified]** |
| Google Takeout | takeout.google.com → YouTube and YouTube Music | `subscriptions` (Channel ID/URL/Title), `music library songs` (Artist Name) [7] | ZIP/TGZ of CSV. Expires in about 7 days, 5 downloads [6] |
| Apple | privacy.apple.com → request a copy | App usage information incl. Apple Music [8] | JSON/CSV/PDF. Exact files **[unverified]** |
| Deezer | Account → My information → Personal data [9] | not listed **[unverified]** | not stated |
| TIDAL | email / contact form (privacy notice §5) [10] | followed artists [10] | "machine-readable" [10] |
| Last.fm | no official export **[unverified]** | – | – |
| ListenBrainz | Settings → Export (open data) | listens, stats | JSON (not needed; read via the API) |

**Parse in the browser.** Read only the artist-bearing files in the ZIP and drop everything else (IPs, user agents, search queries). Send `{name, provider_uri}` pairs to the server. This is the only good option for the Extended history, which carries IP addresses [5].

### ListenBrainz as an intermediary

- **Getting Spotify data in** (two routes, both run by ListenBrainz under its own Spotify integration):
  1. **Connect Spotify** for ongoing listens. Since **2026-07-20**, Spotify forces a reconnect every 6 months (Spotify developer blog 2026-06-18, via LB release notes) [13].
  2. **Upload the Spotify extended streaming history** on LB's "Import listens" page. The history-file importer shipped around **2025-08/09** (LB v-2025-08-27.0 announces it; importer fixes followed in v-2026-09-02.0 and v-2026-09-24.0) [13]. LB also imports Libre.fm, Maloja, PanoScrobbler (2025-11-27), Audioscrobbler `.scrobbler.log` (2026-01-30), Spinitron CSV (2026-03-10) and Navidrome starred tracks (2026-11-11) [13].
- **Last.fm users** can import history into LB through "Connect services". LB's release of **2026-11-23** mentions "the ongoing sudden increase in LastFM imports that caused outages this week" [13]: users are already moving. **Whether LB's Last.fm importer keeps working after 2026-12-01 is unknown [unverified].** It uses the Last.fm read API, which now needs Pro unless LB is a partner. Tell Last.fm users to import into LB before 2026-12-01.
- **Reading**: `GET /1/stats/user/<name>/artists?range=all_time|year|…` [14]. Whether a token is required is not stated on the page **[unverified]**. Send a descriptive User-Agent; LB blocks generic agents (release v-2026-09-02.0) [13].
- **Licence**: ListenBrainz dump licence (CC0) **still not confirmed on a primary page** [unverified]. The MetaBrainz datasets page says "Personal use of our datasets will always be free" [15].
- **Legal**: Spotify's terms bind ListenBrainz, not Stagepoi. Stagepoi reads LB data under MetaBrainz terms, so the Spotify AI/ML ban doesn't flow through to LB-sourced favourites **[interpretation]**. Keep the `source` tag anyway.

### Does Art. 20 cover processing a user-uploaded export?

- **Art. 20(1)** gives the data subject the right to receive their data "in a structured, commonly used and machine-readable format" and to "transmit those data to another controller without hindrance". It binds the *sending* controller (Spotify, Google…) [16].
- **WP242 rev.01** (Article 29 Working Party, adopted 2016-12-13, revised 2017-04-05, endorsed by the EDPB) [3]:
  - "a receiving data controller is responsible for ensuring that the portable data provided are relevant and not excessive with regard to the new data processing".
  - "receiving data controllers are not obliged to accept and process personal data transmitted following a data portability request".
  - The new controller "must clearly and directly state the purpose of the new processing before any request for transmission".
  - Data "not necessary to achieve the purpose of the new processing, should be deleted as soon as possible".
  - Third parties' data in the set (e.g. a friend's name in a shared playlist) may not be used by the receiver "for his own purposes".
- **The providers' developer terms don't cover it.** Spotify's Developer Terms and Policy govern apps using the "Spotify Platform". Spotify's Developer Policy III.9 even exempts SDAs that enable "a user to transfer their personal data" [17]. That clause shows intent; it doesn't apply directly, since Stagepoi isn't an SDA on this route.
- **Conclusion** **[interpretation]**: an upload is processing of personal data the user brings, under Stagepoi's own Art. 6 basis: contract for "show my favourites' concerts", consent for AI recommendations. Art. 20 explains why the user lawfully has the file, and WP242 sets Stagepoi's duties: state the purpose up front, keep only artists, delete the rest.

## Last.fm verification (2026-11-29)

| Date | What | Source |
|---|---|---|
| 2026-11-18 10:28 | "From the 1st December, holding a Last.fm API key will require a Last.fm Pro subscription." New keys require Pro. End users of an app don't need Pro, only the key owner does. "Pro covers personal use, so you'll need a commercial or research licence instead" (partners@last.fm, reply within about 10 business days). Official apps and existing partners are exempt. The stated reason: API traffic, much of it scraping, from "10,000+" key registrations a month | Last.fm Support forum, staff post [1] |
| 2026-11-18 16:17 | Staff: named scrobblers (web-scrobbler, Pano Scrobbler, fmbot, foobar2000, MusicBee…) "will not be affected" | same thread [1] |
| 2026-11-26 | "Pro will not be required to use scrobbling methods": `track.scrobble`, `track.updateNowPlaying`, `track.removeNowPlaying`, `auth.getSession`, `auth.getToken`. **"Any API methods other than the above"** need Pro. A key created under Pro keeps scrobbling after Pro ends | Last.fm Support forum, staff post [2] |
| 2026-11-29 | `last.fm/api/tos`, `last.fm/api/account/create` and `last.fm/pro` return **HTTP 402** to automated fetches, so the ToS could not be re-read. No ToS change was announced in either post | direct fetch |

- **Price**: $4.99/month or $49.99/year according to the Pro page as quoted in a search snippet; the page itself returned 402 **[unverified]**.
- **Effect on Stagepoi**: every read Stagepoi needs (`user.getTopArtists`, `library.getArtists`, `user.getRecentTracks`) needs a Pro key from 2026-12-01. "Pro covers personal use", and a public app serving other users is plausibly not personal use **[interpretation]**. On top of this, ToS §2.7 (written approval for public pages) and §3.1 (non-commercial) still apply. **Verdict: founder-only with a Pro key. Public use only with a licence from partners@last.fm. Otherwise point users to ListenBrainz.**
- Secondary coverage confirming the date: selfh.st Weekly 2026-11-20 [18], lostfocus.de 2026-11-18 [19].

## Red flags

- **Last.fm from 2026-12-01: Pro key for all read methods, personal use only. Don't build the public flow on it.**
- **Extended streaming history includes IP addresses and user agents. Parse client-side and send only artists.**
- **Screenshots can contain third parties' data and provider artwork. Delete them immediately after extraction, and use a DPA-covered LLM with no training on inputs.**
- **ListenBrainz's Last.fm importer may break or slow down after 2026-12-01 (the outages of 2026-11-23 show the load).**
- **Never fetch a user's public Bandcamp fan page, Spotify profile or Last.fm profile HTML.**

## Sources

1. Last.fm Support, "API keys will require Pro from 1st December" (2026-11-18): https://support.last.fm/t/api-keys-will-require-pro-from-1st-december/121030
2. Last.fm Support, "API Update: Pro will not be required to use scrobbling methods" (2026-11-26): https://support.last.fm/t/api-update-pro-will-not-be-required-to-use-scrobbling-methods/121188
3. Article 29 WP, Guidelines on the right to data portability, WP242 rev.01 (adopted 2016-12-13, revised 2017-04-05): https://ec.europa.eu/newsroom/article29/items/611233
4. MusicBrainz API (URL lookup by `resource`, `inc=url-rels`): https://musicbrainz.org/doc/MusicBrainz_API
5. Spotify, Understanding my data: https://support.spotify.com/us/article/understanding-my-data/
6. Google Account Help, download your data (Takeout): https://support.google.com/accounts/answer/3024190
7. Google Data Portability API, YouTube and YouTube Music schema reference: https://developers.google.com/data-portability/schema-reference/youtube
8. Apple Support, get a copy of your data: https://support.apple.com/en-us/102208
9. Deezer Support, how to request your data: https://support.deezer.com/hc/en-gb/articles/17652312506653-How-to-Request-your-data
10. TIDAL Privacy Notice: https://tidal.com/privacy
11. Google Data Portability API overview: https://developers.google.com/data-portability/user-guide/overview
12. Spotify, data rights and privacy settings: https://support.spotify.com/us/article/data-rights-and-privacy-settings/
13. ListenBrainz server release notes (GitHub releases, read 2026-11-29): https://github.com/metabrainz/listenbrainz-server/releases
14. ListenBrainz Statistics API: https://listenbrainz.readthedocs.io/en/latest/users/api/statistics.html
15. MetaBrainz datasets: https://metabrainz.org/datasets
16. GDPR Art. 20, Regulation (EU) 2016/679: https://eur-lex.europa.eu/eli/reg/2016/679/oj
17. Spotify Developer Policy (effective 2025-05-15) §III.9: https://developer.spotify.com/policy
18. selfh.st Weekly (2026-11-20): https://selfh.st/weekly/2026-11-20/
19. lostfocus.de, "last.fm API" (2026-11-18): https://lostfocus.de/2026/11/18/last-fm-api/
