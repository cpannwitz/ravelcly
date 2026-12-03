# Venues not in the registry yet

Dresden Venues that `venues.json` can't cover yet, and why. Check this list before probing a Venue again. When a reason goes away, add the Venue to `venues.json` and remove it here.

| Reason | Meaning |
|---|---|
| internal API | the programme loads from the venue's undocumented API; `docs/legal/venue-websites.md` says ask first |
| Instagram only | the programme is only on Instagram (or only kept current there); no scraping of social networks (VISION.md) |
| no website | no own website found |
| ticket shop only | the programme is only on a ticket shop page; `docs/legal/ticket-shops.md` treats reading it as scraping a ticketing platform |
| TDM opt-out | the site reserves text and data mining (robots.txt, ai.txt, TDMRep) |
| hard to read | readable only with a reader feature that doesn't exist yet |
| no concerts | no concerts, or none coming up; check again later |

| Venue | Reason | Detail | Tracked in |
|---|---|---|---|
| Alter Schlachthof | internal API | Aust Konzerte's `/api/getEvents`; the HTML is a JavaScript shell | #65 |
| Junge Garde | internal API | same system as Alter Schlachthof | #65 |
| Kulturpalast | internal API | `/api/event/`; the homepage shows only 3 dates. In `venues.json` with only the Dresdner Philharmonie newsletter, so other promoters' concerts there are missing | #65 |
| Koralle | Instagram only | | #63 |
| wasted (formerly Zille / Zilles Anker) | Instagram only | | #63 |
| Kukulida | Instagram only | | #63 |
| HD – Die Rock & Metalbar | no website | also listed as "Heavy Duty", Louisenstraße 28 | |
| Esche Tanzlokal | no website | | |
| Heartbreak | no website | | |
| Café Pawlow | no website | | |
| Barnyard Club | no website | in Radebeul, Kötzschenbrodaer Straße 60A | |
| LOU-1 | ticket shop only | only on louise.ticket.io; ticket.io has no `docs/legal/` file | |
| riesa efau | TDM opt-out | `/.well-known/tdmrep.json` reserves TDM rights; also hosts no concerts | |
| Societaetstheater | hard to read | mostly theatre; the concerts page (183 kB) puts day and month in separate elements, and is too long for `html_llm` | |
| Hanse 3 | no concerts | no events while the association reorganises (2026-12) | |
| Skullcrusher | no concerts | lost its clubhouse; no upcoming gigs | |
| Downtown | no concerts | DJ disco nights only | |
| Alte Feuerwache Loschwitz | no concerts | few concerts; the events page mixes in past events | |
| Projekttheater | no concerts | mostly theatre | |
| Offline Shop | no concerts | a shop and art-market series | |

Booking Agents (SJES, Schoisaal Dresden, urban lab gUG, K&F Records, Aust Konzerte) are not Venues; see #64.
