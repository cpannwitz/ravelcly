# Google Gemini API

- **Status:** free tier: public inputs only · paid tier: `not evaluated` (DPA not researched)
- **Last checked:** 2026-11-27 · **Recheck by:** 2027-05-27 (+6 months)

## What we use it for
Candidate model (gemini-2.5-flash-lite, $0.10/$0.40, free tier for development) and embeddings (`gemini-embedding-001`/`-2`, free on the free tier).

## Allowed
- Free tier for public venue HTML: "That is fine for public venue HTML".

## Forbidden / restricted
- Free tier: "**Free-tier content is used to improve Google products**" ([pricing](https://aistudio.google.com/docs/pricing)); "The Gemini free tier trains on your data". So never newsletters, user data or screenshots on the free tier: "private content (newsletters) never goes through a free tier that trains on data" (VISION.md).
- Pin model IDs: `gemini-2.5-flash` is deprecated and routes to `gemini-3.5-flash-lite` from 2026-12-01.

## What we may store
- Model outputs as Stagepoi's extracted facts (**open**) **[interpretation]**.

## Attribution / display
- n/a

## Open doubts / unverified
- Paid-tier data use, DPA, data region: **not researched**.
- Gemini API terms (as opposed to the pricing page) not read.

## Evidence
- [ai-engineering-stack.md](../research/ai-engineering-stack.md) §4 (source [26]), [VISION.md](../VISION.md) Stack
