# Google Gemini API (Gemini Developer API / AI Studio, not Vertex AI)

- **Status:** `usable: processor` for public Venue pages on the paid tier (allowed by the VISION LLM gate; **conflicts with ADR 0005**, see doubts) · **newsletters: no** (inputs are kept for 55 days for abuse monitoring, with no zero-retention option)
- **Last checked:** 2026-11-30 · **Recheck by:** 2027-05-30 (+6 months)

## What we use it for
Candidate model (`gemini-2.5-flash-lite`, $0.10/$0.40 per M tokens) and embeddings (`gemini-embedding-001`/`-2`).

## Contract
- **Gemini API Additional Terms**, effective 2026-03-23 ([terms](https://aistudio.google.com/docs/terms)). They build on the Google APIs Terms **[unverified: not read]**.
- **Paid Services** means calls through a Cloud Project with an active billing account. Paid tier needs a prepaid balance of at least $5 ([billing](https://aistudio.google.com/docs/billing)).
- **Who may use it**: you must be 18 or older. Use is "for developers building with Google AI models for professional or business purposes, not for consumer use". "Professional" is not defined. We build a data pipeline, which is developer use, not consumer use **[interpretation]**.
- **DPA**: paid prompts are processed under the "Data Processing Addendum for Products Where Google is a Data Processor" (version 10, 2026-05-07, [processor terms](https://business.safety.google/processorterms/)). "Gemini API Paid Services" is on its [services list](https://business.safety.google/services/). It includes SCCs and the EU-US Data Privacy Framework.

## Allowed
- **Paid tier, no training**: Google "doesn't use your prompts ... or responses to improve our products" (Terms, Paid Services).
- **Free tier from Germany, no training either**: "If you're in the European Economic Area, Switzerland, or the United Kingdom, the terms under 'How Google uses Your Data' in 'Paid Services' apply to all Services ... even though they are offered free of charge" (Terms, Unpaid Services). Outside the EEA, the free tier trains on inputs and lets human reviewers read them.
- Sending public Venue pages on the paid tier. The free tier has the same no-training terms from Germany, but no DPA: the DPA covers only "Gemini API Paid Services". Use it for development only.

## Forbidden / restricted
- **Newsletters and other private content: not allowed.** Google keeps prompts, context and outputs "for fifty-five (55) days" to detect policy violations, and authorised staff may review them ([usage policies](https://aistudio.google.com/docs/usage-policies)). No zero-retention option was found. That breaks ADR 0005's no-retention rule.
- **Turn developer logs off.** Logging is "on by default" for projects created on or after 2026-10-26, with 55-day default retention ([logs policy](https://aistudio.google.com/docs/logs-policy)). Never donate logs to datasets: "Do not donate data from API clients available to users in the European Economic Area."
- Pin model IDs: `gemini-2.5-flash` is deprecated and routes to `gemini-3.5-flash-lite` from 2026-12-01.

## Data region
- No EU-only option for the Developer API. Google "may process Partner Personal Data in any country" where it has facilities (DPA §10.1). Vertex AI was not checked.

## What we may store
- Model outputs as Stagepoi's extracted facts (**open**) **[interpretation]**.

## Attribution / display
- n/a

## Open doubts / unverified
- **Conflict with ADR 0005, founder to decide**: the ADR says "Source content goes only to LLM providers that neither train on nor retain it". Venue pages are Source content, and this provider keeps them for 55 days. VISION.md's LLM gate allows public Venue pages. Until the ADR is amended or the gate is tightened, sending public pages here follows VISION but not the ADR.
- Whether "If you're in the EEA" means the developer or the end users. We are both in Germany, so it holds either way.
- Whether a private individual's acceptance makes the DPA apply ("Partner clicked to accept").
- No sub-processor list for the Gemini API was found. The [sub-processor page](https://business.safety.google/subprocessors/) (2025-12-12) does not list it.
- The usage-policies, logs and billing pages show no date.

## Evidence
- Primary sources linked inline above, read 2026-11-30.
- [ai-engineering-stack.md](../research/ai-engineering-stack.md) §4 (pricing)
