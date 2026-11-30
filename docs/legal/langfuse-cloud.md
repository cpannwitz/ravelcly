# Langfuse Cloud

- **Status:** `usable: processor` (EU region) for traces of public Venue pages, only once deleting traces after 90 days works (method unverified) · **newsletters: only with inputs and outputs masked** (Hobby never deletes traces on its own)
- **Last checked:** 2026-11-30 · **Recheck by:** 2027-05-30 (+6 months)

## What we use it for
Tracing every LLM call and running eval experiments. Hobby plan (free, no card), EU region.

## Contract
- **ClickHouse, Inc.** is the contracting party now. langfuse.com/terms redirects to the [ClickHouse General Terms](https://clickhouse.com/legal/clickhouse-general-terms-and-conditions), effective 2026-11-24, with Delaware law. Langfuse GmbH (Germany) appears only as an affiliate. The acquisition was announced on 2026-01-16 **[read via search result only]**.
- **DPA** (effective 2026-04-10, [DPA](https://clickhouse.com/legal/agreements/data-processing-addendum)): it "forms part of and is subject to the agreement", so no separate signature. The pricing page lists "Standard T&Cs & DPA" for Hobby. It includes SCCs Module 2 (Dutch law) plus UK and Swiss variants. Data stays "in the region(s) offered by ClickHouse and selected by Customer" (§6.1).
- **Sub-processors** ([list](https://clickhouse.com/legal/agreements/langfuse-subprocessors), 2026-08-10): AWS in the region you choose. The EU region is Ireland (`eu-west-1`), with Postgres backups in Frankfurt ([data regions](https://langfuse.com/security/data-regions)). There are US support tools, and ClickHouse affiliates in several countries. New sub-processors come with 10 days to object.

## Allowed
- **No use for its own purposes**: ClickHouse processes Customer Data "solely for the purpose of enabling ClickHouse to provide Customer with each Product" (Terms §4.2). No clause allows training. It "will not ... 'sell' or 'share' Customer Personal Data" (DPA §3.2).
- Tracing calls on public Venue pages, provided old traces are deleted (see below).
- Tracing newsletter calls **only with client-side masking**: input and output are replaced before export, so only model, tokens, cost, latency and errors leave the machine. The JS SDK supports this through `LangfuseSpanProcessor({ mask })` ([masking](https://langfuse.com/docs/observability/features/masking)). If the mask function throws, the SDK drops the whole batch, so a bug sends nothing.

## Forbidden / restricted
- **Hobby has no automatic deletion.** "Without a retention policy, Langfuse does not automatically delete your event data" ([FAQ](https://langfuse.com/faq/all/data-access-vs-data-retention)). The 30-day "data access" limit only hides data: "It does not delete anything". Retention policies need the Pro plan. Traces of Source content must therefore be deleted by us, on the same 90-day schedule as Fetches (ADR 0005). Otherwise, mask them.
- **Unmasked newsletter content: not allowed.** It would be kept indefinitely and duplicate the R2 and Fetch copies.
- **No AI features on traces with Source content**, such as LLM-as-judge on live traces or "Ask AI". AI features send Customer Personal Data to AWS Bedrock in the same region ([sub-processors](https://clickhouse.com/legal/agreements/langfuse-subprocessors)). Bedrock is not covered by any file here. Eval experiments on the pinned eval set run their judges on our side.

## What we may store
- n/a (a processor of our traces, not a data source).

## Attribution / display
- n/a

## Open doubts / unverified
- Whether traces can be deleted by age through the API. Not checked. Check this before the first unmasked trace is sent, or mask everything.
- Whether the contracting entity changed because of the acquisition. The pages read do not say.
- Whether LLM-as-judge counts as an "AI Feature" that goes to Bedrock.
- Backups keep data for about 4 to 7 days after deletion ([data regions](https://langfuse.com/security/data-regions)).

## Evidence
- Primary sources linked inline above, read 2026-11-30.
- [ai-engineering-stack.md](../research/ai-engineering-stack.md) §2 (sources [9]–[13])
