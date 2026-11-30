# Music preview embeds

Researched 2026-11-29 against first-party docs and terms. The keyless oEmbed calls were tested live with `curl` on 2026-11-29. **[unverified]** marks gaps and **[interpretation]** marks a reading of the terms. This is not legal advice. It builds on the provider files in this folder; where they already cite a clause, this file links to them instead of repeating the clause.

## TL;DR

- **Recommended fallback order for a small band**: **Bandcamp** (only when the numeric album or track ID is known) → **SoundCloud** (works with just a profile URL) → **YouTube** (video ID) → **Audiomack / Vimeo** → **Spotify or Apple Music** (mostly larger acts; never alongside other providers) → **a plain link-out list** (Mixcloud, Bandcamp profile, Deezer, TIDAL, anything else).
- **For DJs**: SoundCloud → YouTube → **link-out to Mixcloud**. Mixcloud's terms ban widgets on any "non personal / individual" site without its written consent.
- **No API key is needed** for any widget we would use. The oEmbed endpoints of SoundCloud, YouTube, Vimeo, Spotify, Mixcloud and Audiomack all answered without a key (tested 2026-11-29). **Bandcamp has no oEmbed** (`bandcamp.com/oembed` returned 404).
- **Only one player at a time, which is click-to-load and never autoplays.** This satisfies Spotify's and TIDAL's no-integration clauses, SoundCloud's API terms (no aggregated playback, user-initiated plays), YouTube's one-autoplaying-player rule, and German consent law for third-party cookies (§25 TDDDG, formerly TTDSG) **[interpretation]**.
- **Store `(artist_mbid, provider, url_or_id, found_via, checked_at)`**: a link or identifier plus where it came from, never any of the provider's content. No terms read forbid storing a URL or ID found outside the provider's API **[interpretation]**.
- **Paid tier later**: YouTube forbids charging users "to watch content in an embedded YouTube player" (Developer Policies III.F.3.a). Bandcamp, Mixcloud, Spotify widgets and the SoundCloud API terms all limit commercial use. **Keep every embed outside any paywall, and re-check the terms before monetising.**

## How to find an Artist's embeddable item without a restricted API

| Route | What it yields | Notes |
|---|---|---|
| **MusicBrainz artist url-rels** (`/ws/2/artist/<mbid>?inc=url-rels`) | link types `bandcamp`, `soundcloud`, `youtube`, `video channel`, `free streaming` (e.g. Spotify), `streaming` (e.g. TIDAL), `purchase for download` [1] | Gives **profile** URLs. These are enough for SoundCloud (the profile widget works), but not for Bandcamp or YouTube, which need an item ID |
| **MusicBrainz release / recording url-rels** | Bandcamp album URLs, YouTube video URLs, Spotify album URLs [2] | Gives item-level URLs, but coverage is thin for small bands |
| **Wikidata** (CC0) | P3283 Bandcamp profile, **P11354 Bandcamp release ID**, **P12341 Bandcamp track ID**, P3040 SoundCloud ID, P2397 YouTube channel ID, P9509 Mixcloud ID, P13527 Audiomack artist ID, P2514 Jamendo artist ID, P1902 Spotify, P2722 Deezer, P2850 Apple Music, P4576 TIDAL [3] | **P11354's formatter URL is literally `https://bandcamp.com/EmbeddedPlayer/album=$1/size=large`** (regex `\d+`), and P12341's is `…/EmbeddedPlayer/track=$1` [3]. These are the only legal sources found for the numeric Bandcamp ID. Coverage for local bands is near zero |
| **Outbound links on Venue pages** | Bandcamp, SoundCloud and YouTube links in the event text | The pages are already fetched (ADR 0002). Extract the links in the Listing step. This is the best source for small local bands |
| **User or artist paste** | any URL, or a full Bandcamp "Share / Embed" code | The paste carries the numeric Bandcamp ID. Validate against an allowlist of hosts and rebuild the iframe ourselves; never inject the pasted HTML |
| **oEmbed with a URL in hand** | the iframe HTML plus title and thumbnail | Keyless for the providers above. Call it once when the link is stored and cache the result |
| ~~Fetch the Bandcamp album page to read its item ID~~ | | **Avoid.** It is scraping a big global platform, which VISION.md rules out, and Bandcamp's acceptable use policy could not be read (see `bandcamp.md`) |

## Per platform

### YouTube: **use**
- **Method**: IFrame embed `https://www.youtube.com/embed/VIDEO_ID`, or a playlist with `listType=playlist&list=…` [4]. The keyless oEmbed at `youtube.com/oembed` works (tested). A whole-channel embed exists only through the legacy `listType=user_uploads&list=USERNAME` [4]. Deriving the uploads playlist from a channel ID is **undocumented, so don't rely on it**.
- **Key**: none for the player [4][5 III.D.2].
- **Terms** (YouTube API Services Developer Policies; the Terms of Service apply too):
  - **Commercial and ads**: an ad-supported site is a permitted use (III.G.2.c). Ads on a page showing YouTube data need other, independent content on the page (III.G.1.d). No ads in or on the player (III.G.1.c) [5]. The YouTube ToS bans selling ads where YouTube videos "are the only content of value" [6]. A Concert page satisfies this.
  - **Charging**: "must not charge users to watch content in an embedded YouTube player" (III.F.3.a) [5].
  - **Modification**: you may not "modify, build upon, or block any portion or functionality of a YouTube player" (III.I.6). No overlays in front of the player [7]. Minimum player size 200×200 px [7].
  - **Mixing**: no clause against other providers on the page. At most one autoplaying YouTube player at a time [7].
  - **Attribution and privacy**: make clear YouTube is the source (III.F.2.a). Disclose cookies in the privacy policy (III.A.2.g). Turn tracking off for Made for Kids videos (III.E.4.j) [5].
  - **Storing IDs**: the 30-day limit covers "Non-Authorized Data" obtained *via the API* (III.E.4.d) [5]. A video ID taken from MusicBrainz, Wikidata or a Venue page is not API Data **[interpretation]**. Don't fetch titles or thumbnails through the Data API to store them.
- **Autoplay**: `autoplay=1` exists, but "playback will occur without any user interaction" and data is collected on page load (III.E.4.i) [5]. **Use a click-to-load facade with a self-hosted placeholder instead of autoplay.** Privacy-enhanced mode on `youtube-nocookie.com` is widely used, but was not found on the pages read **[unverified]**.
- **Verdict**: use, with the best coverage of any provider, including live clips of local bands.

### Bandcamp: **use with care** (only with a known numeric ID)
- **Method**: iframe `https://bandcamp.com/EmbeddedPlayer/album=<id>/…` or `track=<id>`, generated from an album page's Share/Embed; "Paste the code into the HTML of your website or blog post" [8]. No oEmbed (404, tested).
- **Key**: none.
- **Terms**: the Terms of Use (effective 2026-05-07) **don't mention embedding at all**. The visitor licence is for "personal, non-commercial use", and you may not "otherwise use or exploit any Content for commercial use" [9]. The help centre presents the player as meant for any website [8]. Artists can additionally restrict *exclusive* embeds to a single domain [10], which implies normal embeds are open to anyone.
- **Storing**: an album or track ID is not Content **[interpretation]**. Never copy artwork or tags (see `bandcamp.md`).
- **Autoplay**: not documented on the pages read **[unverified]**. Don't use it.
- **Finding the ID**: Wikidata P11354 / P12341, a user or artist paste, or a Venue page that already includes a Bandcamp embed. Otherwise show a **link** to the Bandcamp profile (MusicBrainz `bandcamp` rel / Wikidata P3283).
- **Verdict**: the most artist-friendly player and ideal for small bands. Use it for the free app when we have an ID. **Before any paid tier, ask Bandcamp in writing**, because the terms' commercial-use language is the most ambiguous of all providers.

### SoundCloud: **use**
- **Method**: `https://soundcloud.com/oembed?format=json&url=<track|set|user URL>` [11]. **A user (profile) URL works too** (tested with a profile URL, 2026-11-29), so a MusicBrainz `soundcloud` rel or Wikidata P3040 is enough: no item lookup is needed. The widget is `w.soundcloud.com/player/?url=…` with `auto_play`, `show_artwork`, `buying`, `sharing`… [12].
- **Key**: the oEmbed and widget pages show no key or `client_id` [11][12], and the live calls worked without one.
- **Terms**: the API Terms of Use (2024-03-30) are written for registered apps and **don't mention the widget or oEmbed** [13]. If they do apply, they ban apps that feature "any advertising, sponsorship or promotion around User Content", ban a "playback experience which aggregates and streams User Content with content from other services", require plays to be "specifically and deliberately initiated by the user", and require credit and a backlink to the uploader and SoundCloud [13]. The consumer Terms of Use (version 01-2026) are JavaScript-rendered and could not be read. Search snippets say they contain "a few restrictions on how you can use our players and widgets", aimed against competing streaming services **[unverified]**.
- **Safe pattern**: one player at a time, no ads next to the widget, keep the uploader credit visible (the widget shows it), user-initiated play.
- **Verdict**: use. It is the easiest fallback because it works from a profile URL alone. DJs and small bands are well represented.

### Mixcloud: **avoid embedding, link out** (unless Mixcloud consents in writing)
- **Method**: keyless oEmbed at `app.mixcloud.com/oembed/?url=…`, which works for shows and profiles (tested). There is also a widget with `hide_cover`, `mini`, `light` and similar options [14][15].
- **Terms** (§3–4, no date on the page): the licence lets you "embed Mixcloud widgets on your personal website, blog or social network profile pages" for "non-commercial and private use only". You are "strictly prohibited from using any of the Mixcloud widgets for any form of commercial use or non personal / individual use (unless pursuant to prior written consent and an agreement from Mixcloud)". Operators of "a commercial or non personal website" should email support@mixcloud.com. Mixcloud may block widgets "at any time and for any reason" [16].
- **Verdict**: Stagepoi is not a personal site, so **link out to Mixcloud by default**. Email support@mixcloud.com if DJ previews matter. This is the one platform where the terms say no outright.

### Audiomack: **use with care**
- **Method**: keyless oEmbed at `creators.audiomack.com/oembed?url=…` (`audiomack.com/oembed` redirects there), which returns an iframe `audiomack.com/embed/song/<artist>/<slug>` (tested). Wikidata has P13527 (artist), P13528 (album) and P13532 (song) [3].
- **Terms**: the Terms of Service (undated, © 2026) don't mention embeds. They forbid users to "Reformat or frame any portion of any web page that is part of the Service", and ban spiders and scrapers [17]. Embedding Audiomack's own player is not framing a web page **[interpretation]**. No first-party page saying "embed anywhere" was found; that wording came only from a search snippet **[unverified]**.
- **Verdict**: use with care, as a niche fallback (hip-hop, Afrobeats, some DJs).

### Vimeo: **use with care**
- **Method**: keyless oEmbed at `vimeo.com/api/oembed.json?url=…` (tested). Domain-restricted videos need the requesting domain [18].
- **Terms**: the Developer Addendum (last updated 2026-03-09) covers "embeddable video players", and "By accessing or using any Developer Interface, you agree to be bound by this addendum". You "may not modify, obscure, or interfere with any element of our embeddable video player", "may not display advertising before, during, or after video playback within the Vimeo Player", and "may not charge End Users a fee for your Application" without written authorisation (§3.4–3.5). Store data only as needed (§4.1) [19].
- **Verdict**: use with care, for music videos and live sessions of some bands. The §3.5 fee clause matters for a paid tier.

### Spotify: **use with care** (alone on the view)
- **Method**: keyless oEmbed at `open.spotify.com/oembed?url=…`, which supports "artist, album or track" (tested with an artist URL) [20]. Embed `open.spotify.com/embed/artist/<id>`.
- **Terms**: the embeds page says "By using Spotify Embeds, you accept the Spotify Developer Terms" [21] (v10, effective 2025-05-15). The Widget Terms (v2.0, 2014-05-27) also apply: display widgets only "on any website or webpage controlled by you", "without alteration"; "You may not use a Widget to locally cache any Spotify Content"; "You may not collect or store personal information about Spotify users"; and "You shall not create any product or service by integrating the Spotify Platform… with" third-party services (IV.2.f) [22]. See `spotify.md` for the commercial clause.
- **IDs**: Wikidata P1902, or a MusicBrainz `free streaming` rel.
- **Verdict**: use with care. It is only for Artists where nothing better exists, and **never on the same view as another provider's player**. Logged-out users hear previews; full playback needs login **[playback behaviour unverified]**.

### Apple Music: **use with care** (terms not found)
- **Method**: players from Apple Music Marketing Tools (`embed.music.apple.com/…`, reachable, HTTP 200). Logged-out listeners get "a 30-second clip"; subscribers hear full tracks [23].
- **Terms**: no embed-specific terms were found. The Marketing Tools page describes the player as something artists put on their own sites [23]. The Identity Guidelines forbid altering badges and using a lockup when "badges from other music services appear" [24]. **[Embed licence unverified.]**
- **Verdict**: use with care, as the last streaming fallback (ID: Wikidata P2850). Prefer a link-out until the terms are found.

### Deezer: **avoid** (unchanged)
- The widget is keyless (`widget.deezer.com/widget/<theme>/<type>/<id>`, including artist) [25], but the 2026 terms grant Plugin rights only to approved developers. See `deezer.md`. Link out instead.

### TIDAL: **avoid embedding for now** (stricter than before)
- The Embed Generator is bound to the Developer Terms, which prohibit "Integrating TIDAL content with content or streams from another service" (see `tidal.md`). Combined with the other providers on an Artist page, the safe choice is a link-out. The developer portal pages render client-side and could not be re-read on 2026-11-29.

### Jamendo: **avoid for now**
- The API needs credentials; "The API may be used freely for non-commercial uses", and other uses need a quote. Attribution and backlinks are required, and caching is limited (API terms, last modified 2013-09-17) [26]. No embed widget is documented on the API page [27]. Almost no local bands are on it.

### Free Music Archive: **avoid**
- No current first-party API or embed documentation was found. Only third-party listings refer to it **[unverified]**.

### Internet Archive: **avoid** (except artist-uploaded CC items)
- Embeds exist (`archive.org/embed/<identifier>`, Share → embed) [28]. The Terms of Use require you to certify that use "will be noncommercial and will be limited to noninfringing or fair use" (2014 revision, per the IA blog) [29]. Rights vary by item. It is only useful for a band that uploaded its own CC-licensed material.

### Not researched
- **hearthis.at** (popular with German DJs; its API page redirects to RapidAPI), **Mirlo**, **Faircamp** (self-hosted static sites), **Nina Protocol**, **Amazon Music**. Link out only.

## Implementation notes

- **Click-to-load facade**: render a local placeholder (name, provider logo or text, play button). Load the iframe only on click, after the consent notice. Every provider above sets third-party cookies or collects data on load (e.g. YouTube III.E.4.i) [5]. **[§25 TDDDG analysis: interpretation.]**
- **Provider picker**: choose one provider per Artist view using the fallback order. Show the others as plain text links ("Also on: …"). Plain links aren't "integration" under the Spotify or TIDAL terms **[interpretation]**.
- **No autoplay**: browsers block unmuted autoplay anyway, and the SoundCloud and YouTube terms push towards user-initiated play.
- **Rebuild iframes from stored IDs** with fixed attributes (`sandbox`/`allow` minimal, `loading="lazy"`); never echo provider HTML or user-pasted HTML.
- **Re-check links**: re-run oEmbed occasionally and drop dead items (404 means the item was removed or made private).

## Sources

1. MusicBrainz artist-url relationship types: https://musicbrainz.org/relationships/artist-url
2. MusicBrainz URL relationship style guide: https://musicbrainz.org/doc/Style/Relationships/URLs
3. Wikidata property search and entity data (P11354, P12341 formatter URLs and regexes), fetched 2026-11-29: https://www.wikidata.org/wiki/Property:P11354, https://www.wikidata.org/wiki/Property:P12341
4. YouTube embedded player parameters: https://developers.google.com/youtube/player_parameters
5. YouTube API Services Developer Policies: https://developers.google.com/youtube/terms/developer-policies
6. YouTube Terms of Service (effective 2022-01-05): https://www.youtube.com/t/terms
7. YouTube Required Minimum Functionality: https://developers.google.com/youtube/terms/required-minimum-functionality
8. Bandcamp help, embedded player: https://get.bandcamp.help/hc/en-us/articles/23020711574423-How-do-I-create-a-Bandcamp-embedded-player
9. Bandcamp Terms of Use (effective 2026-05-07): https://bandcamp.com/terms_of_use
10. Bandcamp help, exclusive embeds: https://get.bandcamp.help/en/articles/15263063-how-do-i-set-up-an-exclusive-embed
11. SoundCloud oEmbed: https://developers.soundcloud.com/docs/oembed
12. SoundCloud Widget API: https://developers.soundcloud.com/docs/api/html5-widget
13. SoundCloud API Terms of Use (effective 2024-03-30): https://developers.soundcloud.com/docs/api/terms-of-use
14. Mixcloud developers (oEmbed, embed-html): https://www.mixcloud.com/developers/
15. Mixcloud Widget JavaScript API: https://www.mixcloud.com/developers/widget/
16. Mixcloud Terms of Use §3–4: https://www.mixcloud.com/terms/
17. Audiomack Terms of Service: https://audiomack.com/about/terms-of-service
18. Vimeo help, oEmbed overview: https://help.vimeo.com/hc/en-us/articles/12427952430481-Overview-oEmbed
19. Vimeo Developer Addendum (last updated 2026-03-09): https://vimeo.com/legal/service-terms/api
20. Spotify oEmbed reference: https://developer.spotify.com/documentation/embeds/reference/oembed
21. Spotify Embeds overview: https://developer.spotify.com/documentation/embeds
22. Spotify Widget Terms of Use v2.0: https://developer.spotify.com/documentation/embeds/terms
23. Apple Music for Artists, Marketing Tools: https://artists.apple.com/support/1117-apple-music-marketing-tools
24. Apple Music Identity Guidelines: https://marketing.services.apple/apple-music-identity-guidelines
25. Deezer widget generator: https://widget.deezer.com/
26. Jamendo API Terms of Use (last modified 2013-09-17): https://devportal.jamendo.com/api_terms_of_use
27. Jamendo API v3.0: https://developer.jamendo.com/v3.0
28. Internet Archive audio help: https://archive.org/help/audio.php
29. Internet Archive blog, "Update to Terms of Use" (2014-12-30): https://blog.archive.org/2014/12/30/update-to-terms-of-use/
