# Langfuse Cloud

- **Status:** `usable: processor` (EU region) · Source content (Venue pages, newsletters, eval inputs) **only masked** in traces; model, tokens, cost, latency and errors are traced in full
- **Last checked:** 2026-11-30 · **Recheck by:** 2027-05-30 (+6 months)

## What we use it for
Tracing every LLM call and running eval experiments. Hobby plan (free, no card), EU region.

## Contract
- **ClickHouse, Inc.** is the contracting party now. langfuse.com/terms redirects to the [ClickHouse General Terms](https://clickhouse.com/legal/clickhouse-general-terms-and-conditions), effective 2026-11-24, with Delaware law. Their §11.2 allows assignment "to a successor in interest in connection with a merger, acquisition". The acquisition was announced on 2026-01-16 **[read via search result only]**.
- **DPA** (effective 2026-04-10, [DPA](https://clickhouse.com/legal/agreements/data-processing-addendum)): it "forms part of and is subject to the agreement", so no separate signature. The pricing page lists "Standard T&Cs & DPA" for Hobby. It includes SCCs Module 2 (Dutch law) plus UK and Swiss variants. Data stays "in the region(s) offered by ClickHouse and selected by Customer" (§6.1).
- **Sub-processors** ([list](https://clickhouse.com/legal/agreements/langfuse-subprocessors), 2026-08-10): AWS in the region you choose. The EU region is Ireland (`eu-west-1`), with Postgres backups in Frankfurt ([data regions](https://langfuse.com/security/data-regions)). There are US support tools, and ClickHouse affiliates in several countries. New sub-processors come with 10 days to object.

## Allowed
- **No use for its own purposes**: ClickHouse processes Customer Data "solely for the purpose of enabling ClickHouse to provide Customer with each Product" (Terms §4.2). No clause allows training. It "will not ... 'sell' or 'share' Customer Personal Data" (DPA §3.2).
- **Tracing with masking**: the JS SDK masks input, output and metadata before export: `new LangfuseSpanProcessor({ mask: ({ data }) => ... })`, where `data` is "the stringified JSON of the attribute's value" ([masking](https://langfuse.com/docs/observability/features/masking)). If the mask function throws, the SDK drops the whole batch, so a bug sends nothing. Our mask replaces Source content with its length and content hash, which still lets a trace be matched to its Fetch in our database.
- **LLM-as-judge** evaluators call "the model through the project's LLM connection", i.e. our own provider key ([LLM-as-a-judge](https://langfuse.com/docs/evaluation/evaluation-methods/llm-as-a-judge)). Allowed only with an OpenRouter connection under the "ZDR only" setup ([openrouter.md](openrouter.md)).

## Forbidden / restricted
- **Unmasked Source content.** On Hobby nothing is ever deleted automatically: "Without a retention policy, Langfuse does not automatically delete your event data" ([FAQ](https://langfuse.com/faq/all/data-access-vs-data-retention)). Retention policies need Pro at $199/month ([pricing](https://langfuse.com/pricing)). Manual deletion works by trace ID only (`DELETE /api/public/traces`, body `{"traceIds": [...]}`; [data deletion](https://langfuse.com/docs/administration/data-deletion)). There is no filter by age, so unmasked traces would need our own record of trace IDs and a delete job. Masking is simpler, so we mask.
- **AI features** (Halo, "Ask AI", AI-generated evaluator names): "On Langfuse Cloud, AI features use models hosted on AWS Bedrock in your data region" ([AI features](https://langfuse.com/security/ai-features)). "All AI-powered features require an opt-in; they are not enabled by default." Never opt in: Bedrock under Langfuse is not covered here.

## What we may store
- n/a (a processor of our traces, not a data source).

## Attribution / display
- n/a

## Open doubts / unverified
- Whether Langfuse GmbH was the contracting party before the acquisition. The archived terms could not be read, and langfuse.com/blog returned 404. It doesn't change what we may send.
- Backups keep data for about 4 to 7 days after deletion ([data regions](https://langfuse.com/security/data-regions)).
- The Langfuse docs pages show no dates.

## Evidence
- Primary sources linked inline above, read 2026-11-30.
- [ai-engineering-stack.md](../research/ai-engineering-stack.md) §2 (sources [9]–[13])
