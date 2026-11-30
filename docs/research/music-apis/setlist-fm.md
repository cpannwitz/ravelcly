# setlist.fm (attendance history)

Researched 2026-11-28. Event-data use is already covered in `docs/research/dresden-concert-sources.md` (past setlists only, no long-term storage).

## What it is / access model

- REST API, free key via an application form, sent in the `x-api-key` header [1].
- **`GET /1.0/user/{userId}/attended`** lists the concerts a setlist.fm user marked as attended [1]. Many concert-goers already log their history there.

## Capabilities against our features

- Attendance history: yes (by username). Artists: setlists carry MBIDs. Previews, images, genres: none.

## ToS (setlist.fm API Terms, last updated 2019-10-14)

- "You are permitted to use the API solely for non-commercial purposes" [2].
- You may not "Retain any copies of the Setlist.fm data, except for the purposes of retaining cached information for short periods" [2].
- Attribution wherever setlist.fm data is used, with the link from each response; no `nofollow` [2].
- "You may not store any Setlist.fm user data in any data repository which enables any third party access" unless disclosed in your privacy policy [2].

## Red flags

- **No long-term storage, so you can't import attended concerts permanently via the API. Show them live, or let the user confirm each one as a Stagepoi attendance record that they create themselves [interpretation].**
- **Non-commercial only.**

## Verdict

- **Attendance history import: use with care.** Read `/attended` live, have the user confirm each entry, and store the user's own confirmed Attendance (Artist MBID, Venue, date), not setlist.fm data.

## Sources

1. setlist.fm API docs: https://api.setlist.fm/docs/1.0/index.html
2. setlist.fm API terms (last updated 2019-10-14): https://www.setlist.fm/help/api-terms
