# TIDAL

- **Status:** `avoid` (sync and embeds); profile links only
- **Last checked:** 2026-11-29 · **Recheck by:** 2027-05-29 (+6 months)

## What we use it for
Nothing. Link out to an Artist's TIDAL page (Wikidata P4576). Users can request a TIDAL Art. 15/20 export by email.

## Allowed
- Plain profile links **[interpretation: links aren't "integration"]**.

## Forbidden / restricted
- Developer Guidelines v3.0 §III prohibit "Applications that scrape or store end user data", "Integrating TIDAL content with content or streams from another service", "Enabling the transfer of data to another service", "Analyzing TIDAL content ... development of listenership segments or metrics".
- Developer Terms v3.0: "sole purpose of developing and distributing non-commercial applications"; no use "in connection with any artificial intelligence or machine intelligence technologies"; "Do not store TIDAL Content indefinitely."
- The Embed Generator is bound to the Developer Terms, so an embed on a multi-provider Artist page breaches the integration clause.
- Production Mode needs approval incl. source-code review.

## What we may store
- TIDAL artist ID/URL as an External Link (**open**, found via Wikidata/MusicBrainz). Nothing from the API.

## Attribution / display
- If ever used: "TIDAL branding together with a link back"; "equal prominence to all TIDAL Content" (§II).

## Open doubts / unverified
- A one-shot user-initiated import keeping nothing from TIDAL is "a grey zone. Get TIDAL's written OK first."
- Developer portal could not be re-read on 2026-11-29. Rate limits unpublished.

## Evidence
- [music-apis/tidal.md](../research/music-apis/tidal.md), [music-apis/embeds.md](../research/music-apis/embeds.md) § TIDAL
