# Songkick and Bandsintown: exporting a user's tracked artists and attendance

Researched 2026-11-28. API access for event data: see `docs/research/dresden-concert-sources.md` §1 (both turn down hobbyist API keys).

## Songkick

- **Operator**: the privacy policy (last updated 2026-07-09) names **Suno Inc.** (Cambridge, MA) as controller: "Suno acts as the controller of your Personal Information" [1].
- **Rights**: access ("the right to obtain access to your Personal Information") and **portability**: in certain circumstances you can obtain data you provided "in a structured, machine-readable format" and have it sent to another provider. Requests go to **privacy@suno.com**; no web form is mentioned [1].
- **Data held**: account details, "artists you have said you're interested in", listening data from connected services, approximate location [1]. Attendance ("I'm going" / "I went") is not named explicitly **[unverified that an export includes it]**.
- **No self-service export** found in help pages or settings **[unverified, no help article found]**. The user API (tracked artists, past events) is retired for new keys [existing research].
- **Practical route**: the user emails a GDPR Art. 15/20 request, receives the file, and uploads it to Stagepoi. The format is unknown until someone tries.

## Bandsintown

- Privacy pages (corp.bandsintown.com/termsprivacy, bandsintown.com/privacy_request) returned HTTP 403 to my client **[unverified]**. Search results show a privacy request web form at bandsintown.com/privacy_request, plus privacy@bandsintown.com and dpo@bandsintown.com [2].
- No documented export of tracked artists or RSVPs **[unverified]**.
- **Practical route**: same as Songkick (GDPR request → user upload).

## Legal view

- GDPR Art. 20 covers data "provided by" the user and processed on consent or contract "by automated means". Tracked artists and RSVPs qualify; the operator's inferences do not [3]. The operator must answer within one month (Art. 12(3)) [3].
- Once the **user** uploads their own file, Stagepoi is a new controller for that data. Songkick's/Bandsintown's API or website terms don't apply to a user-provided file [interpretation].

## Red flags

- **Never scrape Songkick or Bandsintown profile pages (logged in or public). That is big-platform scraping, against the project's own principles and their terms.**
- **Don't automate the GDPR request on the user's behalf (e.g. sending emails as them). Let the user do it.**

## Verdict

- **Attendance history import: use with care, via user-uploaded GDPR exports only.** Build the parser once a real export file exists (ask the founder to request his own). Until then, offer a CSV import (date, venue, artist).

## Sources

1. Songkick privacy policy (last updated 2026-07-09): https://www.songkick.com/info/privacy
2. Bandsintown privacy request form (search result; page returned 403): https://www.bandsintown.com/privacy_request
3. GDPR (Regulation (EU) 2016/679), Art. 12, 15, 20: https://eur-lex.europa.eu/eli/reg/2016/679/oj
