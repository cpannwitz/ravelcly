# SoundCloud

- **Status:** `link-only` (profile/track URLs + widget via keyless oEmbed) · API sync: `avoid`
- **Last checked:** 2026-11-29 · **Recheck by:** 2027-05-29 (+6 months)

## What we use it for
Preview fallback #2: the widget works from a profile URL alone (MusicBrainz `soundcloud` rel, Wikidata P3040). Good for DJs and small bands.

## Allowed
- Keyless oEmbed (`soundcloud.com/oembed`) and widget (tested 2026-11-29).

## Forbidden / restricted
- API keys need an Artist Pro subscription.
- [API Terms](https://developers.soundcloud.com/docs/api/terms-of-use) (2024-03-30), if they apply to widgets: User Content may not be used "to train or otherwise develop any artificial intelligence technology" or as AI input (§03); "Your app must not include file-save functionality" (§05); no "advertising, sponsorship or promotion around User Content"; no "playback experience which aggregates and streams User Content with content from other services"; plays "specifically and deliberately initiated by the user".
- Keep SoundCloud-sourced data out of the LLM pipeline.

## What we may store
- Profile/track URL and the cached oEmbed iframe parameters (**open** for the URL).

## Attribution / display
- Credit the uploader and SoundCloud with a backlink (the widget shows it). No ads next to the widget, one player at a time.

## Open doubts / unverified
- Consumer Terms (01-2026) unreadable (JS); snippets mention "a few restrictions on how you can use our players and widgets". Artist Pro price unchecked.

## Evidence
- [music-apis/soundcloud.md](../research/music-apis/soundcloud.md), [music-apis/embeds.md](../research/music-apis/embeds.md) § SoundCloud
