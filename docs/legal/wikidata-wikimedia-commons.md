# Wikidata and Wikimedia Commons

- **Status:** Wikidata `allowed: open` (CC0) / Commons images `allowed: open` per file, with attribution
- **Last checked:** 2026-11-28 · **Recheck by:** 2027-05-28 (+6 months)

## What we use it for
Second Artist identity (after MBID); cross-platform IDs for embeds and links (P434, P1902, P2722, P2850, P3283, P11354, P12341, P3040, P2397, P9509, P13527, P3192); genres and attributes (P136, P495, P1303); artist images (P18 → Commons).

## Allowed
- Wikidata data "released into the public domain under Creative Commons Zero" ([licensing](https://www.wikidata.org/wiki/Wikidata:Licensing)), including for AI and paid features.
- Commons images under their file's licence.

## Forbidden / restricted
- All requests need "an informative User-Agent string with contact information, or they may be blocked without notice" ([UA policy](https://foundation.wikimedia.org/wiki/Policy:Wikimedia_Foundation_User-Agent_Policy)).
- Commons: "it is the content creator who must be credited, not the uploader"; "Other restrictions may apply", e.g. personality rights for commercial use of images of people ([reuse](https://commons.wikimedia.org/wiki/Commons:Reusing_content_outside_Wikimedia)).
- Hotlinking "is not recommended" but possible.
- Skip images whose licence is not CC0/PD/CC BY/CC BY-SA.

## What we may store
- **open**: Wikidata QIDs, property values, IDs.
- **open (with attribution)**: Commons image URL plus author, licence and file-page link (from `imageinfo` `extmetadata`).

## Attribution / display
- Every Commons image: author + licence + link, next to the image, "or don't show the image".

## Open doubts / unverified
- ADR 0005's open class names CC BY, not **CC BY-SA**; decide whether share-alike images are allowed.
- `extmetadata` route is standard MediaWiki API, not on the reuse page.
- Coverage for small local bands is low.

## Evidence
- [music-apis/wikidata-wikimedia.md](../research/music-apis/wikidata-wikimedia.md), [music-apis/embeds.md](../research/music-apis/embeds.md)
