# Google Gemini API (Gemini Developer API / AI Studio, not Vertex AI)

- **Status:** `avoid` for Source content, newsletters and public Venue pages alike (inputs are kept for 55 days for abuse monitoring, with no zero-retention option)
- **Last checked:** 2026-11-30 · **Recheck by:** 2027-05-30 (+6 months)

## What we use it for
Candidate model (`gemini-2.5-flash-lite`, $0.10/$0.40 per M tokens) and embeddings (`gemini-embedding-001`/`-2`).

## Contract
- **Gemini API Additional Terms**, effective 2026-03-23 ([terms](https://aistudio.google.com/docs/terms)). They build on the [Google APIs Terms](https://developers.google.com/terms) (2021-11-09): California law, courts of Santa Clara County, no EU carve-out. For Paid Services, governing law moves to the Google Cloud Terms' regional modifications **[unverified: not read]**.
- **Paid Services** means calls through a Cloud Project with an active billing account. Paid tier needs a prepaid balance of at least $5 ([billing](https://aistudio.google.com/docs/billing)).
- **Who may use it**: you must be 18 or older. Use is "for developers building with Google AI models for professional or business purposes, not for consumer use". "Professional" is not defined. We build a data pipeline, which is developer use, not consumer use **[interpretation]**.
- **DPA**: paid prompts are processed under the "Data Processing Addendum for Products Where Google is a Data Processor" (version 10, 2026-05-07, [processor terms](https://business.safety.google/processorterms/)). "Gemini API Paid Services" is on its [services list](https://business.safety.google/services/). It includes SCCs and the EU-US Data Privacy Framework.

## Allowed
- **Paid tier, no training**: Google "doesn't use your prompts ... or responses to improve our products" (Terms, Paid Services).
- **Free tier from Germany, no training either**: "If you're in the European Economic Area, Switzerland, or the United Kingdom, the terms under 'How Google uses Your Data' in 'Paid Services' apply to all Services ... even though they are offered free of charge" (Terms, Unpaid Services). Outside the EEA, the free tier trains on inputs and lets human reviewers read them.
- Synthetic or hand-written inputs only (no Source content), e.g. for trying out the SDK. The free tier from Germany has the same no-training terms, but no DPA: the DPA covers only "Gemini API Paid Services".

## Forbidden / restricted
- **All Source content, public Venue pages included: not allowed.** Google keeps prompts, context and outputs "for fifty-five (55) days" to detect policy violations, and authorised staff may review them ([usage policies](https://aistudio.google.com/docs/usage-policies)). No zero-retention option was found. That breaks ADR 0005's no-retention rule.
- **Turn developer logs off.** Logging is "on by default" for projects created on or after 2026-10-26, with 55-day default retention ([logs policy](https://aistudio.google.com/docs/logs-policy)). Never donate logs to datasets: "Do not donate data from API clients available to users in the European Economic Area."
- Pin model IDs: `gemini-2.5-flash` is deprecated and routes to `gemini-3.5-flash-lite` from 2026-12-01.

## Data region
- No EU-only option for the Developer API. Google "may process Partner Personal Data in any country" where it has facilities (DPA §10.1). Vertex AI was not checked.

## What we may store
- Model outputs as Stagepoi's extracted facts (**open**) **[interpretation]**.

## Attribution / display
- n/a

## Open doubts / unverified
- Whether "If you're in the EEA" means the developer or the end users. We are both in Germany, so it holds either way.
- The DPA takes effect on "the date on which Partner clicked to accept", and Partner is "the counterparty agreeing to this addendum". There is no company-only rule, so an individual can be the Partner **[interpretation]**.
- No sub-processor list for the Gemini API exists where the DPA points ([sub-processors](https://business.safety.google/subprocessors/), 2025-12-12, RCS only). Google Cloud's list did not load.
- **No zero retention on the Developer API**: no ZDR option and no abuse-monitoring opt-out was found. Vertex AI can reach zero retention by settings, but its abuse logging for Google models has no documented opt-out. Through OpenRouter, Google requires Safety Retention ([openrouter.md](openrouter.md)). Gemini stays out for Source content.
- The usage-policies, logs and billing pages show no date.

## Evidence
- Primary sources linked inline above, read 2026-11-30.
- [ai-engineering-stack.md](../research/ai-engineering-stack.md) §4 (pricing)
