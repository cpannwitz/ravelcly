# Deezer

Researched 2026-11-28.

## What it is / access model

- Deezer API (REST) and Deezer Plugins (Widget).
- 2025-10-19, Deezer community manager: Deezer will "disable the possibility of creating new accesses enabling the use of our API by private individuals" [1].
- Terms "Last updated: 27 October 2026": access "is reserved to Developers who have been expressly selected and approved by DEEZER" [2 §I–II].
- Many catalogue endpoints (`api.deezer.com/artist/{id}`) technically respond without a key **[observed by community, not re-tested]**. The terms nonetheless reserve the "Services" (API and Plugins) for approved developers [2].

## Capabilities against our features

| Feature | Status |
|---|---|
| Favourite artists | `/user/{id}/artists` exists, but only for apps that already have access. **No new access** [1] |
| History | `/user/me/history` exists for existing apps **[unverified]** |
| Embeds / previews | Deezer Widget (iframe from widget.deezer.com, no key mentioned on the page) [3]. Terms: sound recordings may be accessed "only… through the Deezer Widget" [2 §III.3] |
| Artist images / genres | catalogue returns artist pictures and album genres **[unverified, not re-tested]** |
| Tour/event data | none |
| Login | OAuth for approved apps only |

## Limits

- "subject to any use limitations, quotas, rate limits or technical restrictions" communicated by Deezer. No numbers given [2 §II(d)].

## ToS (Deezer API Terms, last updated 2026-10-27)

- **Commercial**: "the Developer shall not receive, generate or derive, directly or indirectly, any revenue, income or other consideration" without a separate agreement [2 §III.1].
- **Storage**: "The Developer is not authorised either to make any local copy of any Content available through the Services" [2 §III.4].
- **AI**: "The Developer is not authorised to use any Content in connection with any artificial intelligence systems", and must "implement an effective text and data mining opt-out such as TDMRep" [2 §III.8].
- **Trademarks**: Content may not be "associated with any third-party trademark" [2 §III.1].
- Personal data: the developer is an independent controller [2 §VII.1]. Law: France, courts of Paris [2 §XIII].

## Red flags

- **No API access for private individuals since October 2025. Calling unauthenticated endpoints without approval contradicts the 2026 terms.**
- **No local copies of any Content, so Deezer cannot be used to cache images or metadata.**
- **AI use of Content is banned.**
- **Embedding the widget without being an "approved" developer is unclear under the new terms [interpretation]. The terms grant Plugin rights only to approved developers (§II(h)).**

## Verdict

- **Favourite-Artist sync: avoid** (no access).
- **Previews: avoid for now.** Revisit only if Deezer clarifies that the public widget is free to embed. The widget page itself sets no conditions [3], but the 2026 terms suggest otherwise.
- **Images and genres: avoid.**

## Sources

1. Deezer Community, "API auth impossible", staff reply 2025-10-19: https://en.deezercommunity.com/features-feedback-44/api-auth-impossible-80857
2. Deezer API Terms of Use (last updated 2026-10-27): https://developers.deezer.com/termsofuse
3. Deezer widget generator: https://widget.deezer.com/
