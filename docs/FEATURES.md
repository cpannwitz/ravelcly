# Stagepoi: Features

> Feature ideas and the user stories behind them. Unless stated otherwise, a feature is for everyone and has no set priority or timeframe. **Phase** says when it is expected: _now_ (data pipeline), _next_ (backend + MCP), _later_ (app), _maybe_.
> **Data-model impact** notes what the current phase must already allow for, so the feature doesn't need a painful migration later.

## User stories

1. "I want to go out tonight: what's playing at my favourite Venues?"
2. "I want to explore new music: what's playing today, near where I am, that fits what I like?"
3. "Is my favourite band touring right now? Do they come to my town, and if not, where's the nearest Concert?"
4. "Concert season is starting: I want to plan upcoming Concerts, see which tickets I need, and add them to my calendar."
5. "I went to 25 Concerts last year: which genre did I hear most, and what else might I like this year?"

## Features

### Favourite-Artist sync
Sync favourite Artists from a music service the user already uses (founder: Spotify Premium), so the list doesn't have to be maintained by hand. Official APIs preferred, but recent API restrictions mean other routes are on the table. **Core feature**; needs thorough research (which routes exist, which APIs, what each can and cannot provide).
- Phase: later (research can start earlier)
- Stories: 1, 3, 5
- **Plan** (from `docs/research/music-apis/import-routes-2.md`): one "Import your artists" screen. No ToS-clean one-click Spotify import exists for a public app, so:
  1. Paste or share artist links (Android: share straight from Spotify into the installed web app; iPhone: paste).
  2. Screenshots of the Library → Artists view: text is read on the device, only names are sent on for matching, never the image.
  3. Apple Music via MusicKit (real one-click; Apple Developer Program, $99/year).
  4. YouTube / YouTube Music via Google's Data Portability API (real one-click; EEA/UK/CH, 18+; Google app verification).
  5. ListenBrainz username for ongoing sync (listens, not follows).
  6. Spotify account-data upload, with a deep link to Spotify's privacy page; read in the browser.
  7. CSV (including Exportify exports).
  - Spotify sign-in only for the founder and 4 allowlisted friends; Last.fm only with the founder's own Pro key. App login uses something else (decided in the backend phase).
  - Ruled out: the public-profile/follow trick, reusing another app's credentials, session cookies, scripts or extensions in the user's Spotify session, scraping.
  - Everything maps to MBIDs.
  - A clean one-click Spotify sync isn't possible, so imports are shortcuts. Artist search and follow (below) is the main way to build the list.

### Artist search and follow
Search a database of Artists by name (including name variants) and follow them, as the main way to keep track of bands. It sits next to following Venues. Following an Artist surfaces their Concerts nearby and elsewhere.
- Phase: later
- Stories: 1, 3
- Data-model impact: Artists need searchable name variants and stable IDs (already planned). Artists with no Concert in the database yet could be seeded from MusicBrainz so that small bands can be followed before they play here.

### Recommendations
Suggest unknown Artists, possibly at unknown Venues, that fit the user's taste, based on many aspects: genre, playing style, origin country, instruments, and more. Example: a Rock/Metal fan gets an aggressive Punk band at a Venue they haven't favourited.
- Phase: later
- Stories: 2, 5
- Candidate for paid AI-assisted features

### Attendance history import
Import past Concert attendance from Songkick, Bandsintown or other services, if there is an efficient way.
- Phase: maybe
- Stories: 5

### Music preview
When looking at an Artist, play a song right away through an embed (Spotify, Deezer, TIDAL, Bandcamp, SoundCloud, YouTube), instead of switching apps and searching for the right Artist.
- Phase: later
- Stories: 2
- **Plan** (from `docs/research/music-apis/embeds.md`): bands: Bandcamp (only with a known album/track ID) → SoundCloud → YouTube → Audiomack or Vimeo → Spotify or Apple Music (never next to another provider's player) → plain links. DJs: SoundCloud → YouTube → link to Mixcloud. One click-to-load player per page, no autoplay, store only the URL or ID and where it was found. Venue pages are the best source of these links for local bands.

### Ticket links
Link directly to wherever tickets are sold. Stagepoi doesn't sell or handle tickets.
- Phase: now (collect), later (display)
- Stories: 4

### Images
Show Artist images and Concert posters where possible.
- Phase: later
- Stories: 1, 2

### Tours and festivals
Show when a Concert is part of a tour or festival, with the other dates where possible.
- Phase: later
- Stories: 3

### Calendar
Add planned Concerts to the user's calendar.
- Phase: later
- Stories: 4

### Attendance history and stats
Track attended Concerts; yearly stats (e.g. most-heard genre) feed recommendations.
- Phase: later
- Stories: 5

## Platforms

- **Web app**: required.
- **Native apps** (Android, iOS): nice to have; app store approval is a hassle but may be worth it.
- **Agents and AI marketplaces**: an MCP server plus plugins/skills, so Stagepoi is usable from agent harnesses.

## Monetization ideas

Shelved: Stagepoi is non-commercial (ADR 0005). The earlier rough idea was to charge for expensive AI-assisted recommendations and specific (native) notifications; it would need the non-commercial data excluded or licensed first.
