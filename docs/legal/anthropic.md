# Anthropic (Claude API)

- **Status:** `usable: processor` for public Venue pages (allowed by the VISION LLM gate; **conflicts with ADR 0005**, see doubts) · **newsletters: no** (inputs are kept for up to 30 days, and zero data retention needs a sales agreement)
- **Last checked:** 2026-11-30 · **Recheck by:** 2027-05-30 (+6 months)

## What we use it for
Candidate model `claude-haiku-5-5` ($0.10/$0.50 per M tokens up to 100k prompt tokens) for extraction, is-music classification and the same-Concert judge. A frontier model drafts eval labels.

## Contract
- **Commercial Terms** (effective 2025-06-17, [terms](https://www.anthropic.com/legal/commercial-terms)) govern API use. For a Customer in the EEA, the contracting party is **Anthropic Ireland, Limited**, with Irish law and Dublin arbitration (sections J.2.a, M.7).
- **Individuals**: the Customer is "you or the organization ... that you represent", so a private person is not excluded. But: "Services under these Terms are not for consumer use". "Consumer use" is not defined. Building a pipeline is developer use, not consumer use **[interpretation]**.
- **DPA** (effective 2025-02-24, [DPA](https://www.anthropic.com/legal/data-processing-addendum)): "incorporated into these Terms by reference", so no separate signature. It includes the 2021 SCCs (Module 2 and 3), plus UK and Swiss addenda.
- **Sub-processors** ([trust.anthropic.com/subprocessors](https://trust.anthropic.com/subprocessors)): Google Cloud, AWS and Microsoft Azure (worldwide) for infrastructure, Cloudflare for routing, Stripe for billing, and several US support and fraud tools.

## Allowed
- Sending public Venue pages. **No training**: "Anthropic may not train models on Customer Content from Services" (Commercial Terms §B). The only exceptions are explicit feedback (thumbs up/down) and the opt-in Development Partner Program ([privacy center, 2026-03-16](https://privacy.claude.com/en/articles/7996885-how-do-you-use-personal-data-in-model-training)).

## Forbidden / restricted
- **Newsletters and other private content: not allowed.** ADR 0005 requires providers that neither train on nor retain Source content. Anthropic deletes API inputs and outputs "within 30 days of receipt or generation" ([privacy center, 2026-07-01](https://privacy.claude.com/en/articles/7996866-how-long-do-you-store-my-organization-s-data)). Content flagged under the Usage Policy is kept "for up to 2 years".
- **Zero data retention** exists only as an arrangement with sales, per organization. It does not cover "Any usage in the Claude Console, including playground" ([API and data retention](https://platform.claude.com/docs/en/manage-claude/api-and-data-retention)). It is not known whether a private individual can get it. If we ever get it, newsletters through the API (not the Console) could be allowed, and this file must be updated first.
- Never use the feedback buttons or join the Development Partner Program with Source content: that allows training and 5-year retention.
- Never send Spotify, TIDAL, Deezer or SoundCloud content to any model (see those files).

## Data region
- Data goes "to our servers in the US, or to other countries outside the EEA" ([privacy policy](https://www.anthropic.com/legal/privacy) §5). `inference_geo` offers only `global` and `us`. There is **no EU-only option** ([data residency](https://platform.claude.com/docs/en/manage-claude/data-residency)).

## What we may store
- Model outputs are Stagepoi's own extracted facts (**open**) **[interpretation]**.

## Attribution / display
- n/a

## Open doubts / unverified
- **Conflict with ADR 0005, founder to decide**: the ADR says "Source content goes only to LLM providers that neither train on nor retain it". Venue pages are Source content, and this provider keeps them for up to 30 days. VISION.md's LLM gate allows public Venue pages. Until the ADR is amended or the gate is tightened, sending public pages here follows VISION but not the ADR.
- How content flagged by safety systems is handled for API customers specifically. The privacy policy text about flagged content is written for consumers.
- Whether a private individual can get zero data retention.
- The Consumer Terms were not read.
- Pin `claude-haiku-5-5`. It is a pinned snapshot, released 2026-10-07, retired "not sooner than October 7, 2027" ([model page](https://platform.claude.com/docs/en/models/haiku-5-5/overview)). It is not on the list of "Covered Models" that have a mandatory 30-day minimum retention ([support](https://support.claude.com/en/articles/15425695)).

## Evidence
- Primary sources linked inline above, read 2026-11-30.
- [ai-engineering-stack.md](../research/ai-engineering-stack.md) §4 (pricing)
