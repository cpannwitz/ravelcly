# Songkick and Bandsintown

- **Status:** `avoid` (APIs closed to us; no scraping). User-uploaded GDPR exports: see [user-data-exports-gdpr.md](user-data-exports-gdpr.md)
- **Last checked:** 2026-11-28 · **Recheck by:** 2027-05-28 (+6 months)

## What we use it for
Not as a Source. Later: importing a user's tracked artists and attendance from their own GDPR export.

## Allowed
- The user requests their own data (Art. 15/20) and uploads the file. Songkick: **privacy@suno.com** (controller: Suno Inc., privacy policy last updated 2026-07-09). Bandsintown: privacy request form, privacy@bandsintown.com, dpo@bandsintown.com [from search results; pages returned 403].

## Forbidden / restricted
- Songkick API: "Currently not approving API requests for student projects, educational purposes or hobbyist purposes." Requires a partnership and licence fee ([developer page](https://www.songkick.com/developer)).
- Bandsintown API: keys go to artists and teams; "personal or educational projects" are not accepted ([help](https://help.artists.bandsintown.com/en/articles/7053475-what-is-the-bandsintown-api)).
- "Never scrape Songkick or Bandsintown profile pages (logged in or public)."
- "Don't automate the GDPR request on the user's behalf (e.g. sending emails as them)."

## What we may store
- From a user upload: the user's own Favourites / Attendance (Artist MBID, Venue, date), personal data under GDPR. Nothing from the APIs.

## Attribution / display
- None needed for user-provided data.

## Open doubts / unverified
- Export format unknown; whether Songkick's export includes attendance ("I went") unverified. No self-service export found.
- Bandsintown privacy pages not readable (403).

## Evidence
- [songkick-bandsintown-export.md](../research/music-apis/songkick-bandsintown-export.md), [dresden-concert-sources.md](../research/dresden-concert-sources.md) §1
