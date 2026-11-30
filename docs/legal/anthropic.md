# Anthropic (Claude API)

- **Status:** `not evaluated` (data use, retention, DPA not researched)
- **Last checked:** 2026-11-27 · **Recheck by:** 2027-05-27 (+6 months)

## What we use it for
Candidate model (Claude Haiku 5.5, $0.10/$0.50 per M tokens) for extraction, classification and dedupe on the eval set; a frontier model drafts eval labels.

## Allowed
- Sending public venue HTML (pricing researched only).

## Forbidden / restricted
- Sending private content (newsletters, user taste data, screenshots) until a DPA, EU/SCC transfer terms and "no training on inputs" are confirmed (VISION.md; user-data-exports research: "never use free tiers that train on data").
- Never send Spotify, TIDAL, Deezer or SoundCloud content to any model (see those files).

## What we may store
- Model outputs are Stagepoi's own extracted facts (**open**) **[interpretation; output terms not read]**.

## Attribution / display
- n/a

## Open doubts / unverified
- Commercial terms, training on API inputs, retention, DPA availability and data region: **not researched**. Check before any private content goes through.
- "Credits for new accounts only" (no free tier).

## Evidence
- [ai-engineering-stack.md](../research/ai-engineering-stack.md) §4 (source [27])
