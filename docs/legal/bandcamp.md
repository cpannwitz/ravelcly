# Bandcamp

- **Status:** `link-only` (profile links; embedded player only with a known numeric ID)
- **Last checked:** 2026-11-29 · **Recheck by:** 2027-05-29 (+6 months)

## What we use it for
First choice preview for small bands (`bandcamp.com/EmbeddedPlayer/album=<id>`); profile links (MusicBrainz `bandcamp` rel, Wikidata P3283).

## Allowed
- Embedding the official player: "Paste the code into the HTML of your website or blog post" ([help](https://get.bandcamp.help/hc/en-us/articles/23020711574423-How-do-I-create-a-Bandcamp-embedded-player)).
- Numeric IDs from Wikidata P11354/P12341, a user/artist paste (validated, iframe rebuilt by us), or a Venue page embed.

## Forbidden / restricted
- [Terms](https://bandcamp.com/terms_of_use) (2026-05-07): content "provided only for your own personal, non-commercial use"; prohibited: "Use, reproduction, modification, distribution or storage of any Content for other than personal, non-commercial use".
- No fan API; never scrape fan pages or album pages (to read an ID).
- Don't copy album art or tags.

## What we may store
- Profile URL, album/track ID (**open**; "an album or track ID is not Content" **[interpretation]**).

## Attribution / display
- The player carries its own credit. One player per view, click-to-load.

## Open doubts / unverified
- Terms don't mention embedding. Acceptable use policy 404. "Before any paid tier, ask Bandcamp in writing."

## Evidence
- [music-apis/bandcamp.md](../research/music-apis/bandcamp.md), [music-apis/embeds.md](../research/music-apis/embeds.md) § Bandcamp
