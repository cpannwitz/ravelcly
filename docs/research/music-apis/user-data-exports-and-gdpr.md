# Non-API routes: user-uploaded exports, manual import, and GDPR

Researched 2026-11-28.

## Routes

| Route | What the user does | What Stagepoi gets |
|---|---|---|
| **Spotify account data download** | Privacy settings → request "Account data" (and/or "Extended streaming history") → upload the ZIP | "Your Library: a summary… of the content saved in Your Library", which includes artists. Streaming history: "A list of items… listened to or watched in the past year". **Follow only gives counts** ("The number of followers the account has"), not names. Extended history covers "the account's lifetime" with timestamps, platform, country and IP address [1] |
| **Google Takeout (YouTube / YouTube Music)** | Takeout → YouTube → upload | subscriptions, YouTube Music library, watch history **[file contents unverified]** |
| **Last.fm scrobbles** | ~~Read by username via the API~~: from 2026-12-01 this needs a Pro-owned key, for personal use only (see `lastfm.md`, `import-routes.md`). Route Last.fm users through ListenBrainz instead. Last.fm has no official file export **[unverified]** | |
| **ListenBrainz import** | User imports a Spotify extended history into ListenBrainz → Stagepoi reads by username | MBID-mapped top artists (see `listenbrainz.md`) |
| **Songkick / Bandsintown** | GDPR Art. 15/20 email or form → upload (see `songkick-bandsintown-export.md`) | tracked artists, maybe RSVPs |
| **Manual / CSV / paste** | type artist names, paste a list or URLs (Spotify/Bandcamp/etc. artist URLs), CSV `artist[,mbid]`. OPML is for feeds, not artists, so skip it | names → MBID matching |

## Legality

- **Spotify's Developer Terms don't apply** to a file the user downloads and uploads: no Spotify Platform, Client ID or Spotify Content via API is involved. Spotify's own Developer Policy even exempts "enabling a user to transfer their personal data" [2]. This removes the 5-user cap and the AI/ML ban, which bind developers [interpretation; not legal advice].
- The export contains the user's own personal data; Stagepoi becomes an independent **controller** for whatever it keeps.
- **GDPR Art. 20(1)**: data the user "provided to a controller", processed on consent or contract "by automated means", in "a structured, commonly used and machine-readable format". **Art. 20(2)**: direct controller-to-controller transfer "where technically feasible" [3]. Stagepoi cannot demand a direct transfer; the user brings the file.

## GDPR implications of storing listening data

- **Lawful basis**: contract (Art. 6(1)(b)) for "show concerts of my favourites"; **consent** (Art. 6(1)(a)) for anything beyond that, e.g. AI recommendations or keeping full history [3].
- **Minimisation** (Art. 5(1)(c)): parse the export **in the browser or in memory**, keep only the artist list (+ play counts if stats need them), and discard IPs, user agents, timestamps per stream and search queries. The extended history contains IP addresses and device data [1].
- **Special categories (Art. 9)**: listening data can reveal religion, political views or sexual orientation (e.g. religious or political music). The CJEU held that data which *indirectly* reveals special categories is covered (C‑184/20, *OT*, 2022-08-01; C‑252/21, *Meta v Bundeskartellamt*, 2023-07-04) [4][5]. **Treat derived taste profiles as potentially sensitive, ask for explicit consent before profiling for recommendations, and never share them.**
- **Profiling** (Art. 22 / Recital 71): recommendations are profiling but have no legal effect, so Art. 22 doesn't bite. Transparency duties (Art. 13–14) still apply [3].
- **Rights to provide**: export (Art. 20 applies to Stagepoi too), delete (Art. 17), and a privacy policy before collection (also required by Spotify, TIDAL and SoundCloud terms).
- **Processors**: an LLM provider that sees user taste data is a processor. It needs a DPA and EU/SCC transfer terms; never use free tiers that train on data (consistent with VISION.md).
- **Public GitHub repo**: never commit real exports or fixtures with users' data; synthesise test files.

## Verdict

- **Spotify export upload: use.** It is the realistic way to give >5 Spotify users their favourites legally. The downside is that it is one-shot and manual (re-upload to refresh; Spotify delivers within days **[delivery time not stated on the page]**).
- **Manual / paste / CSV: use** (always-available fallback).

## Sources

1. Spotify, Understanding my data: https://support.spotify.com/us/article/understanding-my-data/
2. Spotify Developer Policy §III: https://developer.spotify.com/policy
3. GDPR, Regulation (EU) 2016/679: https://eur-lex.europa.eu/eli/reg/2016/679/oj
4. CJEU C‑184/20, OT v Vyriausioji tarnybinės etikos komisija (2022-08-01): https://curia.europa.eu/juris/liste.jsf?num=C-184/20
5. CJEU C‑252/21, Meta Platforms v Bundeskartellamt (2023-07-04): https://curia.europa.eu/juris/liste.jsf?num=C-252/21
