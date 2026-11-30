# Mail providers for stagepoi.com: research notes

Researched 2026-11-27. Each claim cites the page that owns it, as fetched on that date. **[unverified]** marks anything I could not confirm against a primary source on that date. This is a short survey, not an exhaustive one.

> **Decision 2026-11-30:** the domain is registered at Cloudflare, and newsletters go through Email Routing to an Email Worker, which stores them in R2 (setup 2 below). Netcup and Migadu are not used. The rest of this file is the original survey.

## TL;DR

- **Now: Migadu Micro, $19/year.** It has IMAP, plus-addressing (on by default, and it files each `+tag` into its own folder), catch-all, and unlimited addresses. Limits are 200 incoming and 20 outgoing mails per day, which covers a receive-mostly newsletter inbox. DNS stays at Netcup.
- **Cheapest alternative: Purelymail, $10/year.** It has IMAP, plus-addressing, catch-all and routing rules. Where it hosts mail and what its sending limits are were not stated on the pages I read.
- **Alternative with no IMAP at all: Cloudflare Email Routing plus an Email Worker** (free). The Worker gets the raw MIME for every inbound mail and can parse it (`postal-mime`) and push it straight into the pipeline. The catch is that DNS has to move to Cloudflare, and nobody gets a mailbox to read.
- **Ruled out for the pipeline:** Zoho Free has no IMAP. Proton reaches IMAP only through the Bridge desktop app, which is awkward on a server.
- **Later, for sending:** use a separate transactional API from a subdomain (`mail.stagepoi.com`). Free tiers: Brevo (300/day), Resend (3,000/month, 100/day), Cloudflare Email Sending (3,000/month, but only on Workers Paid), Postmark (100/month). Keep the mailbox provider for receiving only.

## Comparison

Prices are as published on 2026-11-27. "Out/day" means sending limits.

| Provider / plan | Price | IMAP for imapflow | Plus-addressing | Catch-all | EU hosting | Sending limits | Notes |
|---|---|---|---|---|---|---|---|
| **Netcup Webhosting 1000** | from €2.69/month incl. VAT [1]. Minimum term: a Netcup comparison table says 12 months [2] | Yes **[unverified: IMAP host/ports not on the pages read]** | **[unverified]** | **[unverified]**. The setup page does not mention it [3] | Germany (Netcup is a German host) **[unverified: DC location not on the pages read]** | 250 mails per 60 min by default, hard cap 750 per 24 h [3] | Plesk-based control panel (WCP) [3]. The pages say only "numerous" addresses; mailbox count not stated [1]. Adds a web hosting product that Stagepoi doesn't need. Whether the existing domain-only contract includes any mailbox: **[unverified]** |
| **Migadu Micro** | $19/year (billed yearly only) [4] | Yes, `imap.migadu.com:993` TLS [5] | Yes, built in, no setup. It auto-creates a folder per tag [6] | Yes [5] | Swiss company ("Made in Switzerland") [4]. **[unverified: server location]** | 200 in / 20 out per day, about 25% overage allowed before deferral [4] | Unlimited addresses. Domains "almost unlimited" [4]. Micro lacks only mailbox-limit settings, welcome messages and multi-admin [4]. Auth is plain password, no app passwords listed [5] |
| **Purelymail** | $10/year flat, "no hard limits" [7] | Yes, with IDLE [8] | Yes, on by default for custom domains, can be switched off [8] | Yes, through routing rules [8] | **[unverified: not stated]** | **[unverified: not stated]** | Custom routing rules included at no charge [8] |
| **mailbox.org Standard** | €3/month billed yearly (€36/year), or €4 month-to-month [9] | Yes (all private plans) [9] | **[unverified]** | **[unverified]** | Germany, Berlin data centres [9] | **[unverified]** | Custom domain from Standard up. 50 custom-domain aliases [9] |
| **Fastmail Individual** | €5/month billed yearly (€60/year) [10] | Yes, with third-party clients **[page inconsistent per plan]** [10] | **[unverified on pricing page]** | **[unverified on pricing page]** | You choose EU or USA data residency [10] | **[unverified]** | Custom domain on all plans except Basic [10] |
| **Proton Mail Plus** | $2.49/month billed yearly, $4.99 month-to-month [11] | **Only through Proton Mail Bridge**, a desktop app for macOS/Windows/Linux. No headless mode is documented [12] | **[unverified]** | Yes [11] | Swiss company [11] **[unverified: server location]** | **[unverified]** | Poor fit for a server pipeline: you would have to run Bridge next to imapflow. Business plans mention "SMTP Submission" for apps [12] |
| **Zoho Mail Forever Free** | €0, up to 5 users, 5 GB each, 1 domain [13] | **No.** "IMAP / POP / Active Sync nicht enthalten" [13][14] | **[unverified]** | **[unverified]** | Free plan only in "selected data centres" [13] | **[unverified]** | Fails requirement 1. Mail Lite price was not readable on the page |
| **Infomaniak Mail Service** | CHF 1.50/month **[from search snippet of the pricing page; page itself did not render]** [15] | **[unverified]** | **[unverified]** | Yes, Infomaniak has a catch-all FAQ [16] | Switzerland **[unverified]** | 500 per day, 100 recipients per mail **[search snippet]** [15] | Up to 300 users **[search snippet]** |
| **Cloudflare Email Routing + Email Workers** | Inbound routing unlimited and free on the Workers Free and Paid plans [17] | **None.** It forwards mail or hands it to a Worker. No mailbox is stored | Yes (RFC 5233), off by default. `+detail` is kept in `message.to` [18] | Yes, apex domain only [18] | US company, global edge **[unverified: processing region]** | Forwarding to verified addresses is free. Other outbound needs Workers Paid: 3,000/month included, then $0.35 per 1,000 [17] | Needs Cloudflare DNS [19]. Max 200 rules per domain, 200 destination addresses, 25 MiB per message [20]. Workers Free CPU limits can fail heavy parsers [20] |

## Can a Worker replace IMAP?

Yes. The `email()` handler gets the raw MIME stream (`message.raw`) plus envelope sender and recipient. It can parse with `postal-mime`, forward to verified addresses, reject, or send one reply [21]. A Worker could parse each venue newsletter and POST it (or write it to R2 or a queue) to the pipeline. That is push instead of polling, and there is no password to store.

The trade-offs:

- DNS (nameservers) must move from Netcup to Cloudflare [19]. The domain can stay registered at Netcup.
- Nobody gets a mailbox. `contact@` would have to forward to a personal address, and the newsletter archive would live wherever the Worker puts it.
- Pipeline code moves into a Worker runtime and out of the Node pipeline (ADR-worthy if chosen).

A hybrid also works: Migadu now, and Cloudflare later only if polling IMAP becomes a pain.

## Recommendation for now: Migadu Micro

Why: it is the cheapest option that verifiably meets all four current needs (IMAP, plus-addressing, catch-all, several addresses), its limits fit a receive-mostly inbox, and DNS stays at Netcup. Its plus-addressing auto-folders mean that `newsletters+scheune@stagepoi.com` lands in folder `scheune`. imapflow can then read per folder, or read the `To:`/`Delivered-To:` header.

Watch:

- 200 incoming per day. With a few dozen venues that is plenty. Migadu defers rather than bounces up to about 25% over the limit [4].
- No app passwords. Give `crawler@` its own mailbox with its own password and use it only for the pipeline. Store the password as a secret.
- Spam filtering: **[unverified]** how aggressive it is with newsletters. Check the Junk folder for the first weeks, or have imapflow read Junk as well.

Suggested layout: mailboxes `newsletters@` (pipeline reads it) and `contact@`. Add `crawler@` as an alias or as a separate mailbox if the crawler needs its own identity. Turn catch-all on only if you want typo addresses caught, because it also catches spam to random addresses.

### DNS records at Netcup (Migadu)

**[unverified: exact values]**. Migadu's DNS guide URL returned 404 on 2026-11-27, so these are the usual Migadu records from memory. Copy the exact ones from the Migadu admin panel's "DNS Records" page after you add the domain.

| Type | Name | Value | Purpose |
|---|---|---|---|
| TXT | `@` | `hosted-email-verify=<code from Migadu>` | domain ownership |
| MX | `@` | `10 aspmx1.migadu.com.` | inbound |
| MX | `@` | `20 aspmx2.migadu.com.` | inbound fallback |
| TXT | `@` | `v=spf1 include:spf.migadu.com -all` | SPF |
| CNAME | `key1._domainkey` | `key1.stagepoi.com._domainkey.migadu.com.` | DKIM |
| CNAME | `key2._domainkey` | `key2.stagepoi.com._domainkey.migadu.com.` | DKIM |
| CNAME | `key3._domainkey` | `key3.stagepoi.com._domainkey.migadu.com.` | DKIM |
| TXT | `_dmarc` | `v=DMARC1; p=quarantine;` | DMARC (start with `p=none` if unsure) |
| CNAME | `autoconfig` | `autoconfig.migadu.com.` | optional, mail-client autoconfig |
| SRV | `_imaps._tcp` | `0 1 993 imap.migadu.com.` | optional |

Delete any MX/SPF records Netcup put there by default. There must be only one SPF TXT on `@`.

## If the domain is bought at Cloudflare (checked 2026-11-30)

Cloudflare Registrar sells domains at cost ("You only pay what is charged by registries and ICANN") [26]. Since DNS then sits at Cloudflare anyway, the main drawback of Email Routing above goes away.

**agentic-inbox** [27] is Cloudflare's Apache-2.0 "self-hosted email client with an AI agent, running entirely on Cloudflare Workers". It needs a catch-all rule pointed at its Worker, Durable Objects (one SQLite store per mailbox), R2 for attachments, Workers AI for the agent, the Email Service `send_email` binding, and Cloudflare Access in production. It has a web UI and an MCP server at `/mcp`, but **no IMAP**. It has no releases, and its README says nothing about cost or the plan it needs. **Verdict: not a fit.** It is a whole mail client plus an AI agent, where we only need to receive newsletters and put them in the pipeline. Its storage and auth (Durable Objects, Access) also bring along more than we want to maintain.

**Fitting setups, cheapest first:**
1. **Email Routing catch-all → forward to the free test mailbox.** Newsletters go to `newsletters+venue@stagepoi.com` and arrive in the test mailbox, and the pipeline keeps reading over IMAP. €0, no code, and the `+venue` detail stays in the `To:` header [18].
2. **Email Routing → a small Email Worker that writes the raw MIME to R2 unparsed** (R2 free tier: 10 GB-month [28]). The pipeline reads the `.eml` files from R2 and parses them with `postal-mime` itself. This avoids IMAP, and since the Worker doesn't parse, the 10 ms CPU limit on Workers Free shouldn't matter.

**Chosen: setup 2 directly**, without a mailbox in between. Both setups are receive-only. Sending to arbitrary recipients needs Workers Paid ($5/month minimum) [28]. Before adopting either, create `docs/legal/cloudflare.md`, because newsletter content would pass through Cloudflare.

## Later: transactional sending

Send from a subdomain such as `mail.stagepoi.com`. That keeps the app's sending reputation, SPF and DKIM apart from the Migadu mailboxes, and it avoids the 20-per-day Micro limit.

| Service | Free tier | Cheapest paid | Notes |
|---|---|---|---|
| Brevo | 300/day (≈9,000/month), API + SMTP relay, sending only after account approval [22] | $9/month for 5,000 **[search snippet]** | French company **[unverified: hosting]** |
| Resend | 3,000/month, 100/day, 3 domains [23] | Pro $20/month, 50,000 | Sending region configurable, EU not confirmed on the page [23] |
| Cloudflare Email Sending | Only to verified addresses on Workers Free. 3,000/month on Workers Paid, then $0.35 per 1,000 [17] | Workers Paid **[unverified: $5/month]** | Natural fit if DNS is already on Cloudflare |
| Postmark | 100/month [24] | Basic $15/month, 10,000 [24] | Strong deliverability reputation |
| Amazon SES | $200 in new-account credits, usable within 12 months; à la carte $0.10 per 1,000 [25] | Pay as you go | Cheapest at volume. Needs a sandbox exit request **[unverified]** |

For near-zero cost, Brevo's free tier is the most generous today. Resend has the nicest developer experience for a TypeScript app.

## Sources

1. Netcup hosting (DE), https://www.netcup.com/de/hosting
2. Netcup hosting comparison, https://www.netcup.com/en/hosting/hosting-comparison
3. Netcup Helpcenter, "Email setup manage", https://www.netcup.com/en/helpcenter/documentation/web-hosting/email-setup-manage
4. Migadu pricing, https://www.migadu.com/pricing/
5. Migadu guides index, https://migadu.com/guides/ (catch-all: https://migadu.com/guides/catchall/)
6. Migadu plus addressing, https://migadu.com/guides/plus_addressing/
7. Purelymail pricing, https://purelymail.com/pricing
8. Purelymail features, https://purelymail.com/docs/features
9. mailbox.org prices, https://mailbox.org/en/prices
10. Fastmail pricing, https://www.fastmail.com/pricing/
11. Proton Mail pricing, https://proton.me/mail/pricing
12. Proton IMAP/SMTP setup, https://proton.me/support/imap-smtp-and-pop3-setup
13. Zoho Mail pricing, https://www.zoho.com/mail/zohomail-pricing.html
14. Zoho Mail IMAP access, https://www.zoho.com/mail/help/imap-access.html
15. Infomaniak Mail Service prices, https://www.infomaniak.com/en/ksuite/service-mail/prices (search snippet only)
16. Infomaniak catch-all FAQ, https://www.infomaniak.com/de/support/faq/126/mail-service-catchall-adresse-erstellen
17. Cloudflare Email Service pricing, https://developers.cloudflare.com/email-service/platform/pricing/
18. Cloudflare Email Routing rules and addresses, https://developers.cloudflare.com/email-service/configuration/email-routing-addresses/
19. Cloudflare enable Email Routing, https://developers.cloudflare.com/email-routing/get-started/enable-email-routing/
20. Cloudflare Email Routing limits, https://developers.cloudflare.com/email-routing/limits/
21. Cloudflare Email Workers, https://developers.cloudflare.com/email-routing/email-workers/
22. Brevo transactional email, https://www.brevo.com/products/transactional-email/
23. Resend pricing, https://resend.com/pricing
24. Postmark pricing, https://postmarkapp.com/pricing
25. Amazon SES pricing, https://aws.amazon.com/ses/pricing/
26. Cloudflare Registrar, https://developers.cloudflare.com/registrar/
27. cloudflare/agentic-inbox README, https://github.com/cloudflare/agentic-inbox
28. Cloudflare Workers pricing, https://developers.cloudflare.com/workers/platform/pricing/
