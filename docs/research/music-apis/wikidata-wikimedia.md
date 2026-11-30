# Wikidata and Wikimedia Commons

Researched 2026-11-28.

## What it is / access model

- Wikidata: a free, keyless SPARQL endpoint and REST/Action API. Structured data is "released into the public domain under Creative Commons Zero" [1].
- Wikimedia Commons: free media, each file with its own licence [2].
- All Wikimedia requests need "an informative User-Agent string with contact information, or they may be blocked without notice". No generic agents like `curl` or `Python-urllib` [3].

## Capabilities against our features

Useful properties (labels confirmed via the Wikidata API on 2026-11-28):

| Property | Use |
|---|---|
| P434 MusicBrainz artist ID | join key |
| P1902 Spotify artist ID, P2722 Deezer artist ID, P2850 Apple Music artist ID, P3283 Bandcamp profile ID, P3040 SoundCloud ID, P3192 Last.fm ID | embed and link targets **without calling those APIs** |
| P18 image | artist photo on Commons |
| P136 genre, P495 country of origin, P1303 instrument | recommendation attributes |

- No user favourites, history, previews or events.

## Licence

- Data: CC0, no attribution needed [1].
- Commons images: "Each media file has its licensing specified on its file description page". Some licences require that "the original creator be attributed", and "it is the content creator who must be credited, not the uploader" [2].
- "Other restrictions may apply", such as personality rights: commercial use of images of people may need the subject's consent [2].
- Hotlinking "is not recommended" but possible; licence conditions still apply [2].
- Licence and author per file come from the MediaWiki `imageinfo` API with `iiprop=extmetadata` **[not on the reuse page; standard MediaWiki API]**.

## Red flags

- **Every Commons image needs per-file attribution (author + licence + link). Show it next to the image, or don't show the image.**
- **Skip images whose licence is not CC0/PD/CC BY/CC BY-SA (e.g. fair-use files, which Commons does not host, may still appear via other wikis). Validate the licence before display.**
- **Coverage for small local bands is low.**

## Verdict

- **Images: use** (the best legal artist-photo source), with stored attribution.
- **Genres and attributes: use.** CC0 makes it the safe long-term genre source, including for paid or AI features.
- **Identity cross-links (embed IDs): use.**

## Sources

1. Wikidata:Licensing: https://www.wikidata.org/wiki/Wikidata:Licensing
2. Commons: Reusing content outside Wikimedia: https://commons.wikimedia.org/wiki/Commons:Reusing_content_outside_Wikimedia
3. Wikimedia Foundation User-Agent Policy: https://foundation.wikimedia.org/wiki/Policy:Wikimedia_Foundation_User-Agent_Policy
4. Wikidata API (property labels): https://www.wikidata.org/w/api.php?action=wbgetentities&ids=P434|P1902|P2722|P2850|P3283|P3040|P3192|P18|P136|P495|P1303&props=labels&languages=en
