# Bandcamp

Researched 2026-11-28.

## What it is / access model

- Bandcamp's developer APIs are the Account API, Sales Report API and Merch Orders API, for "Labels and merchandise fulfillment partners" only [1]. **No fan API**: no collection, wishlist or following endpoints [1].

## Capabilities against our features

| Feature | Status |
|---|---|
| Followed artists / collection | no API. The fan's collection is visible on their public fan page, but scraping it is ruled out (see below) |
| Embeds / previews | the Bandcamp embedded player, generated from an album or track page; the code goes into "the HTML of your website or blog post" [2]. Excellent coverage for small bands |
| Images / genres | album art and free-form tags on pages. No API |
| Tour/event data | none via API |
| Login | none |

## ToS (Bandcamp Terms of Use, effective 2026-05-07)

- Content is "provided only for your own personal, non-commercial use"; "You shall not sell, license, rent, or otherwise use or exploit any Content for commercial use" [3].
- Prohibited: "Use, reproduction, modification, distribution or storage of any Content for other than personal, non-commercial use" [3].
- AI: Bandcamp "will not use, and will not permit others to use, any Artist's Music to train models to generate sound recordings" [3].
- The terms do not explicitly address embedding [3]. The help centre presents embeds as intended for any website [2].
- Bandcamp's acceptable use policy could not be retrieved (404 at /acceptable_use_policy) **[unverified]**.

## Red flags

- **No fan API. Scraping fan pages to read a user's collection is storage of Content beyond personal use. Avoid.**
- **Don't copy album art or tags into the database. Link and embed only.**

## Verdict

- **Favourite-Artist sync: avoid.** At most, let users paste their Bandcamp artist URLs into the manual import.
- **Previews: use.** Embed the official player for an album found via MusicBrainz url-rels / Wikidata P3283, or via a user or venue link.

## Sources

1. Bandcamp developer page: https://bandcamp.com/developer
2. Bandcamp help, creating an embedded player: https://get.bandcamp.help/hc/en-us/articles/23020711574423-How-do-I-create-a-Bandcamp-embedded-player
3. Bandcamp Terms of Use (effective 2026-05-07): https://bandcamp.com/terms_of_use
