# GitHub (public repo cpannwitz/stagepoi)

- **Status:** `allowed: open` (only open content may be committed)
- **Last checked:** 2026-11-29 · **Recheck by:** 2027-05-29 (+6 months)

## What we use it for
Public code repo, issues (`gh`), and the project contact in the crawler User-Agent until a domain exists.

## Allowed
- "the public repo holds code, labels and docs" (ADR 0002). Synthesised test files.

## Forbidden / restricted (never commit)
- Raw Fetches, venue HTML, newsletter emails / `.eml`, eval inputs: they "live only in the database or a gitignored `evals/fixtures/`" (ADR 0002).
- Real user data exports or fixtures with users' data: "never commit real exports or fixtures with users' data; synthesise test files" (user-data-exports research).
- Any live-only or excluded data: Spotify/TIDAL/Deezer payloads, setlist.fm data, Ticketmaster content, Last.fm data, API responses kept as fixtures.
- Copied images (posters, cover art, Commons files without their attribution).
- Secrets: API keys (LLM providers, OpenRouter, Ticketmaster, setlist.fm, Last.fm, Spotify client secret), Langfuse keys, mailbox passwords, database URLs. Store as secrets/env, never in `.env` committed.
- The founder's personal data beyond what's needed (e.g. personal email).

## What we may store
- Code, docs, ADRs, eval labels (Stagepoi's own extracted facts).

## Attribution / display
- n/a

## Open doubts / unverified
- No `.gitignore` exists yet; `evals/fixtures/` and `.env` must be ignored before the first fixture or secret appears.
- Whether eval labels quoting copyrighted titles/descriptions are fine to publish: labels are facts **[interpretation]**; avoid long quoted description text.
- GitHub's own terms not researched (not needed for this policy).

## Evidence
- [ADR 0002](../adr/0002-fetch-listing-concert.md), [music-apis/user-data-exports-and-gdpr.md](../research/music-apis/user-data-exports-and-gdpr.md), [VISION.md](../VISION.md) Politeness
