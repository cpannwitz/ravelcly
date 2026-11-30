# Cloudflare (Registrar, DNS, Email Routing, Workers, R2)

- **Status:** `usable: processor` (the DPA is part of the self-serve contract; there is no explicit no-training clause for R2 or email content)
- **Last checked:** 2026-11-30 · **Recheck by:** 2027-05-30 (+6 months)

## What we use it for
- Registrar and DNS for stagepoi.com.
- Email Routing with subaddressing: `newsletters+<venue>@stagepoi.com` goes to an Email Worker.
- An Email Worker that writes each raw email (MIME), unparsed, to an R2 bucket. The pipeline reads the bucket through the S3-compatible API.
- Later, maybe: Email Sending, and Workers or Pages hosting.

All of this is on free plans. Cloudflare is the processor; Stagepoi is the controller of the newsletter copies (VISION.md "Mail").

## Contract
- **Main contract: the Self-Serve Subscription Agreement**, last updated 2025-09-12 ([terms](https://www.cloudflare.com/terms/)). It brings in the Service-Specific Terms, the Domain Registration Agreement, and the plan limits in the docs. The Website and Online Services Terms do not apply to products ([website-terms](https://www.cloudflare.com/website-terms/)).
- **Free plans** (§2.6): "We will have no liability for any harm or damage arising out of or in connection with any Free Services". Cloudflare may end Free Services at its discretion.
- **DPA** (v6.4, effective 2026-04-03): "hereby incorporated by reference" (Terms §6.1, [DPA](https://www.cloudflare.com/cloudflare-customer-dpa/)). It includes the 2021/914 SCCs (Modules 2 and 3), with the EU-U.S. Data Privacy Framework used first. Sub-processor changes get 30 days' notice, with 10 days to object.
- **Processor role**: "Cloudflare is a data processor for any of the content provided by Customers" ([privacy policy](https://www.cloudflare.com/privacypolicy/) §6).
- **US company** (Cloudflare, Inc., San Francisco), with California law and arbitration. The [H2 2025 transparency report](https://cf-assets.www.cloudflare.com/slt3lc6tev37/zItVXCvbb4LZpYG4Uh10R/7b27bba39755f0a4344acb946977704d/2H_2025_Cloudflare_s_Transparency_Report_Legal-v2.pdf) says it requires a search warrant before handing over stored customer content.
- **Service-Specific Terms (Developer Platform)**, last updated 2026-09-28, cover Workers, R2, Email Routing and Email Sending ([link](https://www.cloudflare.com/service-specific-terms-developer-platform/)).

## Allowed
- Hosting and storing content on the Developer Platform: "Unlike most Cloudflare products, the Developer Platform can be used to host content".
- Receiving newsletters we subscribed to and routing them to a Worker. The only ban is on unsolicited email that breaks anti-spam laws.
- WHOIS redaction for a private person, free. Name, email and postal address show as "Data Redacted"; state and country stay public under ICANN policy ([docs](https://developers.cloudflare.com/registrar/account-options/whois-redaction/)).

## Forbidden / restricted
- **Registrar**:
  - Cloudflare nameservers are mandatory. Moving DNS elsewhere means transferring the domain to another registrar (Domain Registration Agreement §6.1, [link](https://www.cloudflare.com/domain-registration-agreement/)).
  - No transfer out within 60 days of registration (§4.4).
  - Contact data must be "complete, up-to-date, accurate and reliable". Not answering a verification request within 15 days can end the domain without refund (§2.2).
- **No delivery guarantee**: Email Routing has no SLA. Cloudflare "does not provide durable storage or 'Inbox' services". Emails larger than 25 MiB, or from senders that fail authentication or are on block lists, are rejected ([limits](https://developers.cloudflare.com/email-routing/limits/), [postmaster](https://developers.cloudflare.com/email-routing/postmaster/)).
- **Sending is restricted**: Email Sending is for "Transactional Emails" from our own domain only. Sending to anyone beyond verified addresses needs Workers Paid. Replying from the routed domain is not supported.
- **No mining of Cloudflare itself**: §2.2.1(e) bans automated querying or data mining of Cloudflare's services. Our scraping never touches Cloudflare.
- **The free plan has limits**: 100,000 Worker requests a day, and 10 ms CPU per invocation. Email Workers count toward the CPU and memory limits ([limits](https://developers.cloudflare.com/workers/platform/limits/)). So the Email Worker must only stream the raw email to R2 and never parse it.

## What we may store
- n/a as a data source. As a processor, R2 holds the private newsletter copies under the §44b TDM rules ([tdm-text-and-data-mining.md](tdm-text-and-data-mining.md), ADR 0005):
  - Create the bucket with the **EU jurisdiction** (`eu`). It can't be changed later, and it needs the `<account_id>.eu.r2.cloudflarestorage.com` endpoint ([data location](https://developers.cloudflare.com/r2/reference/data-location/)).
  - Delete unpinned emails after 90 days, e.g. with an R2 lifecycle rule **[unverified: lifecycle rules not checked]**.
  - Never make the bucket public.

## Attribution / display
- n/a

## Open doubts / unverified
- **AI training**: the only explicit no-training clause covers Workers AI and AI Gateway. For R2 and email content, the limits are the licence "to the extent necessary to provide the Services" (Terms §2.5.1) and the DPA's purpose limit (clause 3.1). Cloudflare may use derived "Network Data" to improve its services (§2.5.5). Our reading is that R2 objects and emails are Customer Content, not Network Data **[interpretation]**. Recheck whenever the terms change.
- **Free plans and the DPA**: whether the DPA explicitly covers free accounts. It is incorporated into the self-serve agreement, which covers free plans **[unverified]**.
- **Email Routing logs**: it keeps `from`, `to`, `subject` and `messageId` per event, queryable for 31 days ([analytics](https://developers.cloudflare.com/email-routing/get-started/email-routing-analytics/)). The claim that it doesn't store email content comes from the 2021 launch blog post only, not the terms **[unverified as a current commitment]**.
- **R2 on the free tier**: whether the EU jurisdiction works there, and whether a payment method is required **[unverified]**. Check in the dashboard when creating the bucket.
- **Request quota**: whether inbound emails count toward the 100,000 requests a day **[unverified]**. Irrelevant at our volume.
- **Subaddressing**: the earlier research found it in the docs ([mail-providers.md](../research/mail-providers.md) [18]). This check didn't confirm it **[recheck at setup]**.
- **Certification and sub-processors**: neither the live DPF listing nor the sub-processor list was checked.
- **Price**: .com sells at cost, about US$10.46 a year according to a third-party site **[unverified]**.

## Evidence
- [mail-providers.md](../research/mail-providers.md) (Cloudflare sections, sources [17]–[21], [26]–[28])
- Primary sources linked inline above, read 2026-11-30.
