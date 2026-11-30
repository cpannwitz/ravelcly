# OpenRouter

- **Status:** `usable: processor` for public Venue pages through ZDR endpoints · **newsletters: not yet**. Possible through zero-data-retention endpoints once the open doubts below are settled
- **Last checked:** 2026-11-30 · **Recheck by:** 2027-05-30 (+6 months)

## What we use it for
Candidate model `openai/gpt-oss-20b` ($0.03/$0.13 per M tokens). One key covers the whole model comparison, including `google/*` and `anthropic/claude-haiku-5.5`.

## Contract
- **Terms** and **privacy policy**, both last updated 2026-08-31 ([terms](https://openrouter.ai/terms), [privacy](https://openrouter.ai/privacy)). OpenRouter, Inc. is in New York. New York law applies, with binding arbitration. You must be 18 or older. Individual accounts exist (Terms §3.1).
- **DPA** (2026-08-26, [DPA](https://openrouter.ai/data-processing-agreement)) includes SCCs Module 2 (Irish law) and a UK addendum. Hosting: "Google Cloud Platform hosting in US regions". But Terms §10.2 offers the DPA to organisations or "commercial, for-profit purposes", so a private user may not be covered.
- **Sub-processors** are listed at [trust.openrouter.ai](https://trust.openrouter.ai/) **[unverified: not read]**. Read it before newsletters go through.

## Allowed
- **OpenRouter itself keeps no content**: "OpenRouter does not store your prompts or responses, unless you opt in" ([data collection](https://openrouter.ai/docs/guides/privacy/data-collection)). It keeps metadata such as token counts and latency. "OpenRouter does not use your Inputs or Outputs for model training" (privacy policy).
- **Routed providers** have their own policies, so routing decides what happens to the content. Providers fall into three tiers: zero data retention (ZDR), Safety Retention (no training, but may keep content for abuse monitoring), and Retention/Training.
- Sending public Venue pages through ZDR endpoints. Safety Retention endpoints would follow VISION's LLM gate but not ADR 0005 ("neither train on nor retain"). Founder to decide, as for Anthropic and Gemini.
- **Newsletters, later**: this setup meets ADR 0005 (no training, no retention). Use it only once the open doubts below are settled.
  1. In [privacy settings](https://openrouter.ai/settings/privacy), set **"ZDR only"** for every model group (Anthropic, OpenAI, Google, SpaceXSI, all other models). Do not allow Safety Retention. Self-serve accounts allow it by default: "If you haven't chosen, self-serve accounts allow Safety Retention" ([ZDR](https://openrouter.ai/docs/features/zdr)).
  2. Keep both opt-ins off: "Private Input & Output Logging" and "OpenRouter Use of Inputs/Outputs". The second one trades the right to "improve the product" for a 1% discount ([data collection](https://openrouter.ai/docs/guides/privacy/data-collection)).
  3. Send `provider: { zdr: true, data_collection: "deny" }` on every newsletter request as well. With `zdr: true`, "the request will only be routed to ZDR endpoints". It fails if the model has none.

## Forbidden / restricted
- Newsletters through any endpoint that is not ZDR, including Safety Retention.
- **Google models are effectively out for newsletters**: "Starting October 18, 2026, Google requires Safety Retention for Google models served through Vertex" ([ZDR](https://openrouter.ai/docs/features/zdr)).
- `:free` models: "There are separate settings for paid and free models". Their data terms were not found, so use them for public pages only, and only if the provider does not train.
- 5.5% fee on credit purchases.

## Data region
- In-region routing ([eu.openrouter.ai](https://openrouter.ai/docs/guides/features/in-region-routing)) keeps prompts and completions in Europe. It needs the Business plan. Account, billing and abuse-monitoring data stay outside the EU even then. For gpt-oss-20b, the only EU endpoint is Amazon Bedrock (eu-west-1). The default route goes to US providers under the SCCs.

## What we may store
- Model outputs as Stagepoi's extracted facts (**open**) **[interpretation]**.

## Attribution / display
- n/a

## Open doubts / unverified
- **Whether gpt-oss-20b has a ZDR endpoint.** Only DeepInfra (`bf16/flex`) was seen, and only in a partial read of the [ZDR endpoint list](https://openrouter.ai/api/v1/endpoints/zdr). Test with `zdr: true` before relying on it. If the request fails, the model is not available for newsletters.
- CSAM screening runs on all requests, ZDR included. Flagged content may be kept for review. This is the same kind of retention that rules out Anthropic. We accept it only if the founder agrees that retaining flagged CSAM is not retention of our content in ADR 0005's sense.
- Whether `data_collection: "deny"` also excludes Safety Retention endpoints. The account-wide "ZDR only" setting covers this either way.
- Whether the DPA covers a private, non-commercial user (Terms §10.2).
- Whether an individual account can subscribe to Business for EU routing.

## Evidence
- Primary sources linked inline above, read 2026-11-30.
- [ai-engineering-stack.md](../research/ai-engineering-stack.md) §4 (pricing)
