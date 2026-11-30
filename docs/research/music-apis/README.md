# Music APIs: favourite-Artist sync and related features

Researched 2026-11-28 against primary sources (developer docs, ToS, changelogs); embeds and import routes added 2026-11-29 ([embeds.md](embeds.md), [import-routes.md](import-routes.md)); Spotify workarounds, exporters and one-click options in [import-routes-2.md](import-routes-2.md) (2026-11-29), whose ranking supersedes import-routes.md. Each provider file cites its clauses. **[unverified]** marks gaps. This is research, not legal advice. Builds on `docs/research/dresden-concert-sources.md` §4; tour/event APIs (Ticketmaster, JamBase, Songkick, Bandsintown) are covered there.

## TL;DR

- **No big streaming service offers an individual developer a public, ToS-clean favourite-Artist sync any more.** Spotify caps Development Mode at 5 users, permanently for individuals. TIDAL bans apps that "store end user data". Deezer closed access to individuals. Apple costs 99 USD per year and needs subscribers. YouTube Music has no API.
- **Realistic routes for a Spotify Premium user**, in order:
  1. **Spotify OAuth** (Dev Mode), for the founder plus 4 allowlisted friends.
  2. **Paste artist links/names or a screenshot** (MusicBrainz URL lookup, LLM extraction), instant and with no provider API.
  3. **Upload of the Spotify GDPR data export** (Your Library → saved artists; streaming history → top artists). No Spotify developer terms apply.
  4. **ListenBrainz username**, optionally after the user imports their Spotify or Last.fm history there.
  5. **CSV.**
  - ~~Last.fm username~~: **from 2026-12-01, all Last.fm read methods need a Pro-owned key and "Pro covers personal use" only** (announced 2026-11-18, revised 2026-11-26). It is founder-only now; public use needs a licence. See [import-routes.md](import-routes.md).
- **Everything resolves to MusicBrainz MBIDs; Stagepoi stores only its own Favourite (MBID + name + source)**, never the provider's payload.
- **Previews** ([embeds.md](embeds.md)): fallback order **Bandcamp (if numeric ID known) → SoundCloud (profile URL is enough) → YouTube → Audiomack/Vimeo → Spotify/Apple → link-outs**. All are keyless; one click-to-load player per Artist view, never autoplay. **Mixcloud's terms ban widgets on non-personal sites without consent, so link out.**
- **Images**: Wikimedia Commons via Wikidata P18, with per-file attribution. Every streaming service restricts artwork to "in connection with" its own content.
- **Genres and attributes**: Wikidata (CC0) for the long term, MusicBrainz genres (CC BY-NC-SA, so non-commercial only), and Discogs styles from the CC0 dumps.

## Comparison

| Provider | Access today (individual, EU) | Followed / top artists | History | Previews / embed | Images | Genres / attributes | AI / ML use | Commercial | Verdict |
|---|---|---|---|---|---|---|---|---|---|
| [Spotify](spotify.md) | Dev Mode: Premium owner, **5 users** | ✅ `/me/following`, `/me/top` | last 50 plays | Embed ✅ | ⚠️ only with content | ❌ deprecated | ❌ banned | non-streaming only | **Use with care** (≤5 users) |
| [TIDAL](tidal.md) | self-service, dev quota | ⚠️ endpoint exists; "store end user data" banned | ❌ | Embed ⚠️ (link out on multi-provider pages) | ⚠️ | ❌ | ❌ banned | ❌ | **Avoid** sync; embed with care |
| [Deezer](deezer.md) | ❌ closed since 2025-10 | ❌ | ❌ | ❌ widget keyless but Plugin rights for approved devs only | ❌ no local copies | ❌ | ❌ banned | ❌ | **Avoid** |
| [Apple Music](apple-music.md) | 99 USD/yr | ✅ library artists | ⚠️ | ⚠️ Marketing Tools embed, terms not found | ❌ not apart from playback | ❌ | ⚠️ "directly relevant" | ❌ no monetising | **Later, with care** |
| [YouTube / YT Music](youtube-music.md) | free; 100-user cap until verified | ⚠️ subscriptions, 30-day storage | Takeout / Portability API | IFrame ✅ | ❌ | ❌ | ⚠️ no derived data | ⚠️ | **Embed: use**; sync: Takeout |
| [Last.fm](lastfm.md) | **Pro-owned key from 2026-12-01**; "personal use" | ✅ no OAuth | ✅ full scrobbles | ❌ | ❌ excluded | tags ⚠️ | not addressed | ❌ licence needed | **Founder-only**; public: avoid without licence |
| [ListenBrainz](listenbrainz.md) | free token | ✅ stats by username | ✅ | ❌ | ❌ | tags, similar ✅ | not addressed | MetaBrainz tiers | **Use** |
| [MusicBrainz](musicbrainz.md) | free, 1 req/s | (collections, rarely used) | ❌ | ❌ | covers only | genres (NC) ✅ | not addressed | NC data needs licence | **Use** (identity, genres) |
| [Wikidata / Commons](wikidata-wikimedia.md) | free | ❌ | ❌ | IDs for embeds ✅ | ✅ with attribution | ✅ CC0 | ✅ CC0 | ✅ | **Use** |
| [Bandcamp](bandcamp.md) | no fan API | ❌ | ❌ | Embed ✅ (needs numeric ID: Wikidata P11354/P12341 or a paste; no oEmbed) | ❌ | ❌ | ❌ | ❌ | **Embed: use** |
| [SoundCloud](soundcloud.md) | **Artist Pro subscription required** | ⚠️ followings | likes, recent | Widget ✅ keyless oEmbed, incl. profile URLs | ❌ | free-text | ❌ banned | partly | **Embed: use**; sync: avoid |
| [Discogs](discogs.md) | free (terms unread, 403) | collectors only | ❌ | ❌ | ❌ restricted | ✅ styles via CC0 dumps | dumps: CC0 | dumps: CC0 | **Dumps: use** |
| [setlist.fm](setlist-fm.md) | free key | ❌ | ✅ attended concerts | ❌ | ❌ | ❌ | – | ❌ | **Attendance: with care** |
| [Songkick / Bandsintown](songkick-bandsintown-export.md) | no API for us | GDPR export | GDPR export | ❌ | ❌ | ❌ | – | – | **Attendance: GDPR upload** |
| [fanart.tv / TheAudioDB](image-databases.md) | free / 8 USD per month | ❌ | ❌ | ❌ | ❌ fan-uploaded, unclear rights | ⚠️ | – | ⚠️ | **Avoid** |
| Mixcloud ([embeds](embeds.md#mixcloud-avoid-embedding-link-out-unless-mixcloud-consents-in-writing)) | keyless oEmbed | ❌ | ❌ | ❌ widgets only on personal, non-commercial sites | ❌ | ❌ | – | ❌ | **Link out** (ask support@mixcloud.com) |
| Audiomack / Vimeo ([embeds](embeds.md)) | keyless oEmbed | ❌ | ❌ | ⚠️ ✅ | ❌ | ❌ | – | ⚠️ Vimeo: no fee without OK | **Embed: with care** |
| Jamendo / FMA / Internet Archive ([embeds](embeds.md)) | key / none / none | ❌ | ❌ | ⚠️ non-commercial | ❌ | ❌ | – | ❌ | **Avoid** |
| [Exports and GDPR](user-data-exports-and-gdpr.md), [import routes](import-routes.md) | user-driven | ✅ Spotify library, Takeout, Apple/Deezer/TIDAL exports, paste/screenshot | ✅ | – | – | – | your own data | ✅ | **Use** |

## Recommendation

1. **Build the provider-neutral core first**: `Favourite(user, artist_mbid, source, source_rank, imported_at)`, plus an MBID resolver (MusicBrainz search → url-rels → Wikidata). Every route below feeds it.
2. **Phase 1 (founder and friends)**: Spotify OAuth (Dev Mode, ≤5), paste links/names and screenshot → LLM, ListenBrainz username, CSV. Last.fm only for the founder (personal Pro key).
3. **Phase 2 (public)**: one "Import your artists" screen (see [import-routes.md](import-routes.md)): paste/screenshot → export upload (Spotify, Takeout, Apple, Deezer; parsed client-side, keep artists only) → ListenBrainz username → CSV. Last.fm only with a commercial or research licence from partners@last.fm. Drop Spotify OAuth from the public UI, or keep it as "beta for allowlisted users".
4. **Previews** ([embeds.md](embeds.md)): Bandcamp → SoundCloud → YouTube → Audiomack/Vimeo → Spotify/Apple → link-outs, by stored URL/ID plus provenance; one provider per view; a click-to-load facade, so no third-party cookies before consent (§25 TDDDG) **[interpretation]**. Keep embeds outside any future paywall (YouTube III.F.3.a).
5. **Images**: Commons only, attribution stored with the image URL. Otherwise no image.
6. **Genres**: Wikidata P136 first, MusicBrainz genres second (tag the source so NC data can be dropped if monetised), Discogs styles from the dumps.
7. **AI features**: feed only CC0 / own data (Wikidata, MusicBrainz core, Stagepoi's own Favourites/Attendance, with user consent) to models. **Never Spotify, TIDAL, Deezer or SoundCloud content.**

## Top red flags

- **Spotify: ML/AI ingestion, user profiling and "derived listenership metrics" are banned, and the 5-user cap is permanent for individuals.**
- **TIDAL: "Applications that scrape or store end user data" are prohibited, as is any AI use.**
- **Deezer: no access for individuals. Unauthenticated endpoint use contradicts the 2026 terms.**
- **Last.fm: from 2026-12-01, a Pro-owned key is needed for every read method, and "Pro covers personal use" only; written approval was already needed for public pages; 100 MB storage cap; images excluded.**
- **Mixcloud: widgets are banned on non-personal or commercial sites without written consent.**
- **Unofficial APIs (`ytmusicapi`, Spotify web-player tokens) and scraping of Bandcamp, Songkick or Bandsintown profiles: never.**
- **Fan-art image sites: unclear copyright. Avoid.**
- **GDPR: listening data can reveal special categories (CJEU C‑184/20, C‑252/21). Minimise, get consent for profiling, and use DPAs with any LLM processor.**
