# setlist.fm

- **Status:** `live-only`
- **Last checked:** 2026-11-28 · **Recheck by:** 2027-05-28 (+6 months)

## What we use it for
Later: showing a user's attended concerts (`GET /1.0/user/{userId}/attended`) so they can confirm each as their own Attendance. Past setlists only, no upcoming shows.

## Allowed
- Free key via application form, non-commercial use: "You are permitted to use the API solely for non-commercial purposes".
- "cached information for short periods". Site rate: max 1 request per 3 s.

## Forbidden / restricted
- "Retain any copies of the Setlist.fm data, except for the purposes of retaining cached information for short periods" ([API terms](https://www.setlist.fm/help/api-terms), last updated 2019-10-14).
- "You may not store any Setlist.fm user data in any data repository which enables any third party access" unless disclosed in the privacy policy.
- No product that competes with the site; data must go to end users immediately.

## What we may store
- Nothing from setlist.fm. Only the user's own confirmed Attendance (Artist MBID, Venue, date), created by the user **[interpretation]**.

## Attribution / display
- Attribution wherever data is shown, with the link from each response; no `nofollow`.

## Open doubts / unverified
- Whether a user-confirmed Attendance derived from a setlist.fm entry counts as a "copy" is an interpretation.

## Evidence
- [music-apis/setlist-fm.md](../research/music-apis/setlist-fm.md), [dresden-concert-sources.md](../research/dresden-concert-sources.md) §1
