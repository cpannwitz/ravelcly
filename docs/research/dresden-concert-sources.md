# Dresden concert sources: research notes

Researched 2026-11-26. Each claim cites the page that owns it. **[unverified]** marks anything I could not confirm against a primary source. **[probed]** means I fetched the site myself on 2026-11-26 (one polite request per page, identifying User-Agent) and report what the HTML contained.

## TL;DR

- **No free aggregator API gives a solo developer good Dresden coverage today.** Songkick and Bandsintown turn down hobbyist and personal projects. Eventbrite's public search is gone. RA, DICE and Eventim have no open API. The only free, self-service options are the Ticketmaster Discovery API (big shows only), the JamBase Developer tier (1,000 calls/month, non-commercial) and setlist.fm (past setlists only, no long-term storage).
- **Venue-first is the right call, and it is cheaper than expected.** Of the 25 venue sites I probed, 5 publish an **iCal feed**, 3 publish **RSS**, 3 embed **schema.org Event/MusicEvent JSON-LD**, 1 exposes **The Events Calendar REST API**, and 2 load their programme as JSON from their own API. The rest are static HTML that links out to ticket shops (Eventim, Reservix, tixforgigs, eventim-light, pretix).
- **Best local secondary source: SAX (cybersax.de).** It is Dresden's city magazine, runs a static HTML day calendar (`/terminal/day/YYYY/MM/DD/`) plus a venue directory, and its robots.txt allows crawling. It has no feed or API.
- **The city has no open events data.** The city calendar (veranstaltungen.dresden.de) is a JavaScript app that calls an undocumented API with a client key baked into the page. Using it would need the city's permission. opendata.dresden.de and GovData have no events dataset.
- **For importing favourite artists, use Last.fm (no OAuth needed for public data) plus MusicBrainz for identity.** Spotify still works for the owner's own account, but only in Development Mode (Premium required, 5 users). Extended access is closed to individuals. Deezer stopped issuing API access to private individuals in October 2025.

---

## 1. Aggregator and API sources

| Source | Free for an individual today? | Dresden-relevant data | Limits | Storage / redistribution terms |
|---|---|---|---|---|
| **Bandsintown API** | **No.** Keys go to artists and their teams. Multi-artist platforms must apply, and "personal or educational projects" are not accepted. Keys are tied to one artist. [1] | Events per artist only. The documented endpoints have no city/location query. [2] | Not stated [2] | "Approved circumstances" only, under the Bandsintown T&C. Multi-artist integrations must show attribution and a call to action. [1] |
| **Songkick API** | **No.** "Currently not approving API requests for student projects, educational purposes or hobbyist purposes." Requires a partnership agreement and a license fee. [3] | (Metro-area calendars, when licensed) | n/a | Partnership agreement [3] |
| **Ticketmaster Discovery API** | **Yes.** Self-service key, usable immediately after signup. [4] | "Event coverage is global" [4]. In practice it holds Ticketmaster-ticketed shows only, and Eventim/Reservix inventory, which dominates German small venues, is not Ticketmaster's. **[unverified: Dresden event count]** | 5,000 calls/day, 5 req/s; HTTP 429 when over [4] | Cache only "for reasonable periods in order to provide the service". Remove content within 24 h when the owner asks. Non-sublicensable. No deriving revenue. [5] |
| **Eventim (CTS)** | **No open API.** Publishers get an affiliate programme through AWIN with a deeplink generator. [6] | n/a | n/a | AWIN terms restrict paid search and price comparison [7]. An undocumented `public-api.eventim.com` is used by scrapers. Off-limits under the project's own rules (big platform). |
| **Eventbrite API** | Partly. The public Event Search endpoint (`GET /v3/events/search/`) was shut down on 12 Dec 2019. [8] Organizer- and venue-scoped endpoints still exist. **[unverified: current docs]** | Only events of organisers/venues whose IDs you already know. Scheune and Club Paula link some events to Eventbrite. [probed] | n/a | Eventbrite API Terms **[not read]** |
| **Resident Advisor (ra.co)** | **No public API.** The ra.co GraphQL endpoint is undocumented. ToS 4.4(f) prohibits "automated devices, scripts, bots, spiders, crawlers or scrapers", and 7.2 allows personal, non-commercial use only. [9] | Electronic/club events | n/a | Off-limits |
| **DICE** | **No.** The Partner API (GraphQL at `partners-endpoint.dice.fm`) is for DICE partners' own events and tickets. The token comes from DICE's MIO dashboard. [10] | n/a | n/a | n/a |
| **setlist.fm API** | **Yes, for non-commercial use.** [11] | **Past** setlists (artist/venue/city history), not upcoming shows | Rate-limited at their discretion. The site itself allows max 1 request per 3 s [12] | No retaining copies "except … cached information for short periods". Data must go to end users immediately. Attribution link required, no `nofollow`. No product that competes with the site. [12] |
| **JamBase Data API** | **Yes.** Developer plan, $0. [13] | Concerts and artists. **[unverified: depth of German/Dresden coverage]** | 1,000 requests/month, 3,600/hour [13] | "Non-commercial", attribution required [13]. Storage terms not on that page. Paid plans start at $600/month [14] |
| **Last.fm events** | **Gone.** The current method list has no `event.*`, `geo.getEvents` or `artist.getEvents`. `geo` has only `getTopArtists` and `getTopTracks`. [15] | none | n/a | n/a |
| **PredictHQ** | 14-day trial, then a "free plan" covering "2 location insights locations with a maximum radius of 2 miles" **[from search snippet of predicthq.com support, page now redirects]**. Paid pricing is not published. [16] | Concerts category exists, but the product targets demand forecasting | n/a | Commercial ToS **[not read]**. Not a fit. |
| **kulturkurier** | **No.** A Berlin company that licenses "Termindaten aus dem Kulturleben in Deutschland" (30,000+ events, 16 categories) through an API. Price on request. [17][18] | Germany-wide, Dresden depth unknown | n/a | Licensed |
| **DZT German Tourism Knowledge Graph** (open-data-germany.org) | **Possibly.** Requires registration and an API key, requested through a form. The data user T&C is a PDF I did not read. [19] Covers "Sehenswürdigkeiten, Touren und Veranstaltungen". Saxony feeds it through SaTourN. [20] | Tourism-grade events (Dresden Elbland region) | **[unverified]** | **[unverified: license, whether small gigs appear]**. Worth one key request. |

Not checked: Reservix, tixforgigs and eventim-light partner feeds. These are the ticket shops Dresden's small venues actually use (see §3). Pulling a venue's shop page counts as scraping a ticketing platform, so the venue's own site is the better source.

## 2. Dresden-local listing sources

| Source | What it is | Machine-readable? |
|---|---|---|
| **SAX / cybersax.de** | Dresden city magazine (SAX Stadtmagazin UG, Bautzner Str. 22, also a promoter [21]). Online calendar "terminal". | TYPO3 [probed]. Static HTML day pages `https://www.cybersax.de/terminal/day/2026/11/28/` that list events with ticket links (reservix, eventim-light, tixforgigs). Venue directory at `/terminal/adressen/address/<slug>/`, useful for venue discovery. No RSS/iCal/JSON-LD found. robots.txt disallows only `/cgi-bin/`. **Best local secondary source for polite scraping.** |
| **veranstaltungen.dresden.de** ("Veranstaltungskalender Dresden Elbland") | The city's official calendar, linked from dresden.de/kultur [probed] | React app. `window.APP_CONFIG` points at `https://veranstaltungen-api.dresden.de` with a hard-coded `API_KEY`, sent as an `api-authorisation-key` header to `/events` and `/locations` [probed]. **Undocumented. I did not call it.** Ask the city (Dresden Information / DMG) for permission or a documented feed before use. Content is touristic (markets, tours, wine), so its music share is unknown. |
| **opendata.dresden.de** | City open-data portal, "über 1.100 Datensätze" [22] | Not CKAN (the `/api/3/action/package_search` endpoint returns 404) [probed]. GovData CKAN search for "dresden veranstaltung" finds 0 datasets. "Dresden Kultur" turns up only things like Baukultur and an accessibility infoportal for culture venues [probed]. **No event data.** |
| **dresden.de Stadtmagazin** | Twice-yearly tourist print magazine from Dresden Information GmbH, published as PDF [23] | PDF only. Not useful. |
| **mvp.de/dresden** | Regional listings site, concerts category [probed] | HTML. JSON-LD has breadcrumbs only, no Event. Links to reservix. |
| **prinz.de/dresden** | City guide, WordPress, "konzerte-livemusik" category [probed] | HTML. JSON-LD has no Event. |
| **regioactive.de, eventfinder.de** | National listing sites | Both returned **HTTP 403** to my client [probed]. Treat them as off-limits. |
| **coloRadio** (coloradio.org) | Free radio, WordPress [probed] | RSS of station news (`/?feed=rss2`) and a radio programme at `programm.coloradio.org`. No concert calendar found. |
| **neustadt-ticker.de** | Online magazine for Dresden-Neustadt, has a "kultur" category [24] | **[not probed]**. Probably a WordPress post feed (editorial, not a calendar). |
| **Universities** | TU Dresden student clubs. Bärenzwinger embeds 23 `Event` JSON-LD blocks on its homepage [probed] | See §3. Hochschule für Musik **[not probed]**. |

Not found: a Dresden equivalent of Leipzig's *kreuzer* with a feed. I found no "Dresdner Kulturkalender" with open data.

## 3. Venue discovery

### 3a. OpenStreetMap (Overpass)

Query: `area[name=Dresden][boundary=administrative][admin_level=6]`, amenity in {music_venue, nightclub, arts_centre, concert_hall, theatre, events_venue} [probed, overpass-api.de]:

- **121 objects**: theatre 49, nightclub 31, events_venue 20, arts_centre 19, concert_hall 1, music_venue 1. 92 of them carry a `website` tag.
- `live_music=yes` matches only 3 objects. Tagging of music venues is poor: only Alter Schlachthof is `music_venue`, Jazzclub Tonne is `concert_hall`, and most clubs are `nightclub`. **Scheune, Beatpol, Altes Wettbüro and Blue Note do not appear** under these tags (they are probably tagged as pub/bar/community_centre).
- **Verdict:** usable as a *seed* for websites and coordinates (about 30–40 relevant results after manual filtering). It is not complete, so cross-check it against the SAX venue directory. OSM data is ODbL, so attribution and share-alike apply to derived databases.

### 3b. Candidate venue list (≈45)

Source tags: **O** = found in OSM with this URL, **P** = homepage probed OK, **K** = from my knowledge or link references (URL not fetched).

| # | Venue | URL | Kind | Src |
|---|---|---|---|---|
| 1 | Beatpol | https://beatpol.de/ | club, indie/rock | P |
| 2 | Chemiefabrik | https://www.chemiefabrik.info/ | club, punk/rock | O,P |
| 3 | Scheune | https://scheune.org/ | cultural centre | P |
| 4 | Alter Schlachthof | https://www.alter-schlachthof.de/ | large hall | O,P |
| 5 | GrooveStation | https://www.groovestation.de/ | club/bar | O,P |
| 6 | Altes Wettbüro | https://altes-wettbuero.de/ | club/restaurant | P |
| 7 | Tante Ju (Liveclub) | https://www.liveclub-dresden.de/ | live club | O,P |
| 8 | Club Puschkin | https://www.clubpuschkin.de/ | club | O,P |
| 9 | Reithalle / Strasse E | https://www.strasse-e.de/ | club complex | O,P |
| 10 | Jazzclub Tonne | https://www.jazzclubtonne.de/ | jazz club | O,P |
| 11 | Blue Note | https://bluenote-dresden.de/ | jazz bar | P |
| 12 | Blaue Fabrik | https://blauefabrik.de/ | jazz/experimental | O,P |
| 13 | riesa efau / Motorenhalle | https://riesa-efau.de/ | cultural centre | O,P |
| 14 | Hole of Fame | https://www.holeoffame.de/ | rock bar | O,P |
| 15 | Ostpol | https://ost-pol.de/ | bar/club | O,P |
| 16 | Zentralwerk | https://zentralwerk.de/ | cultural centre | P |
| 17 | Studentenclub Bärenzwinger | https://baerenzwinger.de/ | student club | P |
| 18 | AZ Conni | https://www.azconni.de/ | autonomous centre, punk | P |
| 19 | Katy's Garage | https://katysgarage.de/ | rock bar | P |
| 20 | Club Paula | https://club-paula.de/ | club | O,P |
| 21 | Junge Garde | https://www.junge-garde.com/ | open-air stage | P |
| 22 | Saloppe | https://www.saloppe.de/ | beer garden/stage | P |
| 23 | Hanse 3 | https://hanse3.de/ | club | P |
| 24 | Festspielhaus Hellerau | https://hellerau.org/ | arts centre | O,P |
| 25 | Societaetstheater | https://www.societaetstheater.de/ | theatre/concerts | P |
| 26 | Kulturpalast | https://www.kulturpalast-dresden.de/ | concert hall | O,P |
| 27 | objekt klein a | http://objektkleina.com | electronic club | O |
| 28 | Sektor Evolution | — (no website in OSM) | electronic club | O |
| 29 | Club Gisela | https://www.gisela.club/ | club | O |
| 30 | Showboxx | https://showboxx.de | club | O |
| 31 | Club Bodenlos | https://club-bodenlos.de/ | club | O |
| 32 | Downtown | https://www.downtown-dresden.de/ | club | O |
| 33 | Lobo Club | https://lobo-club.de/ | club | O |
| 34 | Club SvS | https://club-svs.com/ | club | O |
| 35 | Club Standesamt | https://www.standesamt.club/ | club | O |
| 36 | Skullcrusher | https://www.skullcrusher-dresden.de/ | metal bar | O |
| 37 | kleinvieh | https://kleinvieh-dresden.de | event location | O |
| 38 | DerHalle | https://derhalle.de | hall | O |
| 39 | Alte Feuerwache Loschwitz | https://www.feuerwache-loschwitz.de/ | cultural centre | O |
| 40 | Putjatinhaus | https://www.putjatinhaus.de/ | cultural centre | O |
| 41 | Villa Wigman | https://www.villa-wigman.de | arts centre | O |
| 42 | Stromwerk | https://www.dresden-stromwerk.de/ | event venue | O |
| 43 | Schloss Albrechtsberg | https://www.schloss-albrechtsberg.de/ | concerts/events | O |
| 44 | Altes Pumpenhaus | https://www.altespumpenhaus.de/ | event venue | O |
| 45 | Kukulida | (Instagram only, off-limits) | bar | O |
| 46 | Filmtheater Schauburg | K | cinema, occasional gigs | K (seen in Scheune's tixforgigs links) |
| 47 | Projekttheater Dresden | K | theatre/concerts | K (on SAX) |

Lofthaus (lofthaus-dresden.de) did not resolve [probed].

### 3c. Calendar format per venue (probed sample, 25 sites)

| Venue | Calendar format | Feed / hook | Ticketing linked |
|---|---|---|---|
| **Scheune** | Static HTML + **iCal** | `https://scheune.org/shows.ics`: 51 VEVENTs with URL, SUMMARY, DTSTART (UTC), LOCATION | reservix, eventim, tixforgigs, eventbrite, etix |
| **GrooveStation** | HTML + **iCal + RSS**, `MusicVenue` JSON-LD | `https://www.groovestation.de/calendar.ics` (80 VEVENTs, `REFRESH-INTERVAL PT1H`), `/rss.xml` | — |
| **Blue Note** | WordPress + **iCal**, `MusicVenue` JSON-LD | `https://bluenote-dresden.de/calendar.ics` (149 VEVENTs) | — |
| **Tante Ju** | WordPress **Events Manager (Pro)** plugin | `https://www.liveclub-dresden.de/events.ics` (24 VEVENTs, TZID Europe/Berlin) | eventim |
| **Blaue Fabrik** | WordPress **The Events Calendar** | REST `https://blauefabrik.de/wp-json/tribe/events/v1/events` (JSON, 6 upcoming), `?ical=1` | — |
| **Strasse E / Reithalle** | Legacy static HTML + **RSS** | `http://www.strasse-e.de/strasse-e.xml` (next 15 events, ISO-8859-1) | — |
| **Hole of Fame** | Tailwind static site + **RSS** | `https://www.holeoffame.de/events.xml` (next two weeks) | — |
| **Chemiefabrik** | Static HTML, `/gigs/<id>/` pages with **`MusicEvent` JSON-LD** | Crawl gig links from the homepage, parse JSON-LD | tixforgigs |
| **Bärenzwinger** | Homepage with **23 `Event` JSON-LD** blocks | Parse JSON-LD. Note malformed dates such as `"2026-11-26T19:00+1:00"` and `"2026-12-4"`, so lenient parsing is needed | reservix, eventim, eventbrite |
| **Beatpol** | WordPress. Each gig is a normal **post** (`BlogPosting` JSON-LD, no Event) | `/wp-json/wp/v2/posts` or `/feed/` (10 items). Date is in the content, so it needs HTML/LLM extraction | eventim |
| **Club Puschkin** | WordPress, `/events/<slug>/` pages, not a REST post type | HTML scrape | reservix |
| **Alter Schlachthof** + **Junge Garde** | Same Laravel + JS SPA (Aust Konzerte). The HTML shell is empty | The app JS calls `/api/getEvents`, `/api/getConcert` and others on its own origin [probed JS only, not called] | — |
| **Altes Wettbüro** | Static HTML `programm.html` | HTML scrape | eventim-light, eventim |
| **Ostpol** | Static HTML | HTML scrape | tixforgigs, eventim, loveyourartist |
| **Jazzclub Tonne** | WordPress, HTML list | HTML scrape (no Event JSON-LD found) | reservix (`jazzclubtonne.reservix.de`) |
| **Club Paula** | HTML | HTML scrape | eventbrite, tixforgigs, pretix |
| **Festspielhaus Hellerau** | HTML | HTML scrape | reservix |
| **Societaetstheater** | TYPO3 | HTML, or its reservix shop page | reservix |
| **riesa efau** | TYPO3, `/kalender/YYYY/MM/DD/` | HTML scrape | — |
| **Kulturpalast** | e-publisher CMS | HTML scrape **[not inspected further]** | — |
| **Zentralwerk** | WordPress (booking plugins, no events plugin found) | HTML scrape | — |
| **AZ Conni, Katy's Garage** | Old WordPress (6.1 and 4.2) | `/feed/` likely, **[not checked]** | — |
| **Saloppe, Hanse 3** | Small static or JS sites with a `/programm/` path | HTML scrape **[not inspected]** | — |

Counts: 5 iCal, 3 RSS, 1 TEC REST, 2 Event JSON-LD (+2 MusicVenue-only), 2 own JSON API, the rest HTML. A single generic **iCal + RSS + JSON-LD** adapter covers about 10 of 25 venues. A few thin HTML adapters (or LLM extraction) cover the rest.

### 3d. What the RSS item dates mean (checked 2026-12-01, #29)

Each feed was fetched once with the pipeline's polite client (robots.txt, ai.txt, TDMRep and response opt-outs checked: none reserved; Stagepoi User-Agent). The feed content was not committed (ADR 0002).

| Feed | Item `pubDate` is | Evidence | Registry |
|---|---|---|---|
| GrooveStation `/rss.xml` (50 items, ~2.5 months ahead) | **Event start, true UTC** (`… 19:00:00 GMT`) | Event page for PaulK 2026-12-07 says "Einlass 19:00, Beginn 20:00 Uhr"; the item's `pubDate` is `Mon, 07 Dec 2026 19:00:00 GMT` = 20:00 in Dresden, the same as the page's `MusicEvent` JSON-LD `startDate`. Slugs carry the date too (`/event/2026-12-07-paulk`). Lists non-music items too (quiz, billiards, "Heute geschlossen"). | `groovestation-rss` |
| Strasse E `/strasse-e.xml` (next 15 events, 7 items seen) | **Posting date**, not the event (`Sun, 15 Nov 2026 16:03:05 +0000` for an event on 26 Dec) | The event date is the title prefix: `2026-12-26, Sa : TROPO HEATS XXL CHRISTMAS`. The title has no time; 2 of 7 descriptions give one in free text ("Beginn 20:00"), which is not read yet, so these Listings carry a date only. | `strasse-e-rss` with `config.titleDate` = `^(\d{4}-\d{2}-\d{2}), \S+ : `: the reader takes the local date from the title and cuts the prefix |
| Hole of Fame `/events.xml` ("next two weeks", 16 items, includes the past two weeks) | **Event start with offset** (`Thu, 19 Nov 2026 19:30:00 +0100`) | Item description says "Einlass ab 19:00 Uhr, Filmstart 19:30 Uhr"; title prefix repeats the day (`19. November – …`). All-day items use `00:00` and are read as a midnight start (a club night can really start at midnight, so `00:00` is not treated as "no time"). Many items are not music (film, talks, workshops). | `hole-of-fame-rss` |

Strasse E declares ISO-8859-1 and its bytes are valid Latin-1, but the venue's text is already double-encoded UTF-8 (`Â·`, `â€“`), so descriptions show mojibake after correct decoding. Titles seen so far are ASCII. Hole of Fame titles keep their `DD. Monat – ` prefix.

### 3e. Registry picks (checked 2026-12-03, #10)

Each page was fetched once with the pipeline's polite client and read offline with the Source's reader and config. 25 Venues are in `registry/venues.json`. Pages whose dates use month names ("Fr 04. Dez") go to `html_llm`, because the HTML reader reads numeric months only.

| Left out | Why |
|---|---|
| riesa efau | `/.well-known/tdmrep.json` reserves TDM rights, and it hosts no concerts |
| Alter Schlachthof, Junge Garde, Kulturpalast, Dresdner Philharmonie | the programme loads from the venue's undocumented `/api/…` (venue-websites.md: ask first, #65); Kulturpalast's homepage shows only 3 dates |
| Zentralwerk's iCal feed | hosted on ics.teamup.com, a platform with no `docs/legal/` file; the venue's own page is read instead |
| Societaetstheater | mostly theatre; its concerts page is 183 kB, with the day and month in separate elements |
| Hanse 3, Skullcrusher | no upcoming events (Skullcrusher lost its clubhouse) |
| Downtown | DJ disco nights only |
| Koralle, wasted (formerly Zille), Kukulida | Instagram only (#63) |
| Wu5 calendar page | loads by JavaScript; the homepage's next dates are read instead |
| Alte Feuerwache Loschwitz, Projekttheater | few or no upcoming concerts; Feuerwache's list mixes in past events |

Feeds not used: Katy's Garage `/veranstaltungen/feed/` is a comments feed with no items. Beatpol's `/feed/` dates its gig posts by posting date (§3c), so the RSS reader would get the wrong dates. AZ Conni's `/feed/` was not fetched, because its homepage posts are news and its calendar is `/termine/`. GrooveStation keeps its RSS feed and adds its iCal feed (86 events, with end times), so the eval set (#56) has one Venue whose Concerts appear in two Sources.

Added on the founder's list (2026-12-03): Studentenclub Wu5, objekt klein a, Sektor Evolution, Veränderbar (artderkultur.de). Reithalle is part of Strasse E and Club Puschkin was already in. Not placed yet, because no own website was found: HD – Die Rock & Metalbar ("Heavy Duty", Louisenstraße 28), Esche Tanzlokal, Heartbreak, Café Pawlow, Barnyard Club (Radebeul), Offline Shop (a shop and market series, no concerts found). LOU-1 publishes only on louise.ticket.io, a ticket shop: `ticket-shops.md` treats pulling a shop page as scraping a ticketing platform, and ticket.io has no file yet. Booking Agents are #64.

Jazzclub Tonne offers a newsletter (`/de/service/newsletter/`). It is registered as `newsletters+jazzclub-tonne@stagepoi.com`, and the founder subscribes that address. The newsletter reader (#19) reads it.

## 4. Artist identity sources (importing a user's favourites)

| Source | Usable today? | What you get | Terms |
|---|---|---|---|
| **MusicBrainz** | **Yes**, as the identity backbone (MBIDs, aliases, URL relations to Spotify, Bandcamp etc. through `inc=url-rels`) [25] | Artist lookup/search. User collections and ratings need auth [25] | 1 req/s per IP on average, a meaningful User-Agent with contact info is required, otherwise 503 [26]. Core data is **CC0**, supplementary data is CC BY-NC-SA 3.0 [27]. Non-commercial use of the web service is free [25]. |
| **Last.fm API** | **Yes. Easiest import path.** "Our API is available to anyone" [15]. `user.getTopArtists`, `user.getLovedTracks`, `library.getArtists` work by username for public profiles [15] | Top and library artists, with MBIDs where Last.fm has them | Non-commercial only. Storage capped at a "Reasonable Usage Cap" of 100 MB. Must honour cache headers. Attribution and a link back required. Rate limits at their discretion [28] |
| **Spotify Web API** | **Only for yourself plus 4 others.** New Development Mode client IDs (since 11 Feb 2026) need the owner to have **Premium**, allow **one** dev client ID and **5** authorised users, and get a reduced endpoint set [29]. `GET /me/following` (followed artists) and `/me/top/artists` are **not** in the removed list. `GET /artists` (batch) was removed, so fetch artists one by one with `/artists/{id}` [30]. Extended quota: "only accepts applications from organizations (not individuals)", registered business, **≥250k MAU** [31] | Followed and top artists (OAuth) | Developer Terms. Access stops if the owner's Premium lapses **[from TechCrunch summary of [29], not re-read]** |
| **Deezer API** | **No for new apps.** Deezer "disable[d] the possibility of creating new accesses enabling the use of our API by private individuals" (Deezer community manager, 19 Oct 2025) [32] | `/user/{id}/artists` exists for existing apps | n/a |
| **TIDAL** | **Maybe.** The developer portal is self-service. The v2 JSON:API has `userCollections`, and the collection scopes (`collection.read`) are gated per app by TIDAL in the app dashboard [33] **[unverified: whether a new personal app gets collection.read]** | User's collected artists | TIDAL developer terms **[not read]** |

**Recommendation:** use Last.fm username import first (no OAuth, broad coverage of what people actually listen to). Offer Spotify OAuth for the founder and a few friends within the 5-user Development Mode cap. Resolve everything to MusicBrainz MBIDs. Accept manual or CSV artist entry as a fallback. Skip Deezer.

---

## Recommended source stack (near-zero budget)

1. **Venue registry, tier A (feeds):** Scheune, GrooveStation, Blue Note, Tante Ju (iCal); Strasse E, Hole of Fame (RSS); Blaue Fabrik (TEC REST); Chemiefabrik, Bärenzwinger (JSON-LD).
2. **Venue registry, tier B (HTML or own-JSON):** Beatpol (WP posts), Alter Schlachthof and Junge Garde (own `/api/getEvents`, ask or inspect politely first), Altes Wettbüro, Ostpol, Puschkin, Tonne, Club Paula, Hellerau, riesa efau, Zentralwerk, Kulturpalast.
3. **Secondary / gap-filler:** SAX `cybersax.de/terminal/day/…` daily crawl (about 30 pages for a month ahead), used to discover gigs at venues not in the registry.
4. **Optional API:** Ticketmaster Discovery (free key, `city=Dresden`) for big touring shows. Keep the cache short per its ToS.
5. **Ask for permission:** the city calendar API (veranstaltungen-api.dresden.de) and the DZT Knowledge Graph key. Both are free in principle, but their license and coverage are unverified.
6. **Venue discovery:** OSM Overpass seed + SAX `/terminal/adressen/` directory. Ticket-link domains (reservix subdomains, tixforgigs) help identify promoters.

## Sources

1. Bandsintown, "What is the Bandsintown API": https://help.artists.bandsintown.com/en/articles/7053475-what-is-the-bandsintown-api
2. Bandsintown, API documentation: https://help.artists.bandsintown.com/en/articles/9186477-api-documentation
3. Songkick developer page: https://www.songkick.com/developer
4. Ticketmaster, Getting started: https://developer.ticketmaster.com/products-and-docs/apis/getting-started/
5. Ticketmaster, API Terms of Use: https://developer.ticketmaster.com/support/terms-of-use/
6. Eventim partner page: https://www.eventim.de/campaign/en/eventim-partner
7. AWIN, eventim DE merchant terms: https://ui.awin.com/merchant-profile-terms/11388
8. Eventbrite API group, "Event Search API to be Shut Down on Dec 12, 2019": https://groups.google.com/g/eventbrite-api/c/FT2MsDswdrA
9. RA Terms of Use: https://ra.co/terms
10. DICE Ticket Holders (Partner) API docs: https://partners-endpoint.dice.fm/graphql/docs/index.html
11. setlist.fm API docs: https://api.setlist.fm/docs/1.0/index.html
12. setlist.fm API terms: https://www.setlist.fm/help/api-terms
13. JamBase, compare plans: https://data.jambase.com/pricing/compare
14. JamBase, API pricing: https://apidocs.jambase.com/pricing
15. Last.fm API method list: https://www.last.fm/api
16. PredictHQ pricing: https://www.predicthq.com/pricing (free-plan details from a search snippet of predicthq.com/support/learn-about-our-trial-and-free-plan, which now redirects to docs.predicthq.com)
17. kulturkurier Lizenzierung: https://kulturkurier.info/lizenzierung
18. kulturkurier API docs: https://docs.kulturkurier.de
19. DZT Open Data, Abruf: https://open-data-germany.org/abruf-open-data/
20. TMGS press release on the DZT Knowledge Graph (2023): https://www.sachsen-tourismus.de/fileadmin/Mediendatenbank/Bilder/Presse/Pressemeldungen/PM_2023/20230628_PM_TMGS_Start_des_Knowledge_Graphen_der_DZT.pdf
21. regioactive listing naming SAX Stadtmagazin UG as organiser: https://www.regioactive.de/konzert/konrad-kuechenmeister-dresden-chemiefabrik-2026-11-28-tickets-1J0drLjSyk
22. Dresden open data page: https://www.dresden.de/de/leben/stadtportrait/statistik/open-data.php
23. Dresden Stadtmagazin page: https://www.dresden.de/de/tourismus/information/reiseprospekte/stadtmagazin.php
24. neustadt-ticker kultur category: https://neustadt-ticker.de/category/kultur
25. MusicBrainz API: https://musicbrainz.org/doc/MusicBrainz_API
26. MusicBrainz rate limiting: https://musicbrainz.org/doc/MusicBrainz_API/Rate_Limiting
27. MusicBrainz data license: https://musicbrainz.org/doc/About/Data_License
28. Last.fm API Terms of Service: https://www.last.fm/api/tos
29. Spotify, "Update on Developer Access and Platform Security" (2026-02-06): https://developer.spotify.com/blog/2026-02-06-update-on-developer-access-and-platform-security
30. Spotify, February 2026 Web API Dev Mode migration guide: https://developer.spotify.com/documentation/web-api/tutorials/february-2026-migration-guide
31. Spotify, Quota modes: https://developer.spotify.com/documentation/web-api/concepts/quota-modes
32. Deezer Community, "API auth impossible" (staff reply 2025-10-19): https://en.deezercommunity.com/features-feedback-44/api-auth-impossible-80857
33. TIDAL staff replies on scopes/endpoints, tidal-music GitHub discussions: https://github.com/orgs/tidal-music/discussions/84 (and /78)
- OpenStreetMap Overpass API: https://overpass-api.de/api/interpreter (ODbL: https://www.openstreetmap.org/copyright)
