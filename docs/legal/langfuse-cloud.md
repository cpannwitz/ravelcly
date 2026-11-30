# Langfuse Cloud

- **Status:** `not evaluated` (DPA, sub-processors not researched)
- **Last checked:** 2026-11-27 · **Recheck by:** 2027-05-27 (+6 months)

## What we use it for
Tracing every LLM call and running eval experiments (`langfuse.experiment.run()`), Hobby tier, EU region.

## Allowed
- Hobby: "50k units/month, 30 days data access, 2 users ... no card. US, EU or JP region" ([pricing](https://langfuse.com/pricing)). Core is MIT, self-hostable.

## Forbidden / restricted
- Traces contain prompt inputs (venue HTML, newsletters, possibly user data later). Until the DPA is checked, don't trace private content or user data **[interpretation]**, or self-host.
- Owner changed: "Acquired by ClickHouse, Inc. (announced 2026-01-16)".

## What we may store
- n/a (a processor of our traces, not a data source).

## Attribution / display
- n/a

## Open doubts / unverified
- Terms, DPA, sub-processors, data region guarantees: **not researched**.
- Acquisition announcement read via search result only.

## Evidence
- [ai-engineering-stack.md](../research/ai-engineering-stack.md) §2 (sources [9]–[13])
