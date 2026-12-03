# Venue newsletters (email)

- **Status:** `allowed: open` for extracted facts and URLs only; raw emails private (as [venue-websites.md](venue-websites.md))
- **Last checked:** 2026-11-27 · **Recheck by:** 2027-05-27 (+6 months)

## What we use it for
Source 4 of this phase: venue newsletters sent to `newsletters+<venue>@stagepoi.com`, stored unparsed in R2 by an Email Worker (`packages/email-worker`, see [cloudflare.md](cloudflare.md)), and extracted by an LLM. There is no mailbox and no IMAP.

## Allowed
- Subscribing under a dedicated address (plus-addressing per venue); the Venue registry records which address each newsletter uses.
- Importing a sender's newsletters once its footer was checked for a reservation. The pipeline enforces this: it imports only senders listed in the Source's `config.senders` in `registry/venues.json` and leaves the rest in R2, flagged (#19). A sender with a reservation is never listed; retire its Source.
- Extracting the same Concert facts as from venue websites.

## Forbidden / restricted
- Committing newsletter emails or `.eml` fixtures: they are copyrighted content (ADR 0002) and may hold personal data. Keep them in the DB or gitignored `evals/fixtures/`.
- Sending newsletters through an LLM free tier that trains on inputs: "private content (newsletters) never goes through a free tier that trains on data" (VISION.md). See [google-gemini.md](google-gemini.md).

## What we may store
- **open**: extracted Concert facts, links.
- **Private**: the raw email as a Fetch (DB only), and until import in the EU R2 bucket, never public, 90 days at most ([cloudflare.md](cloudflare.md)).

## Attribution / display
- Source link to the venue (newsletters have no public URL; link the venue site).

## Footer checks
Checked by the founder; a sender with no reservation goes into its Source's `config.senders`.

| Source | Sender | Checked | Reservation |
|---|---|---|---|
| saloppe-newsletter | info@saloppe.de | 2026-12-03 | none |
| zentralwerk-newsletter | woernle@zentralwerk.de | 2026-12-03 | none |
| hellerau-newsletter | bueschel@hellerau.org | 2026-12-03 | none |
| dresdner-philharmonie-newsletter | kommunikation@dresdnerphilharmonie.de | 2026-12-03 | none |
| jazzclub-tonne-newsletter | | not yet: no newsletter has arrived | |

## Open doubts / unverified
- Resolved by ADR 0005: raw Fetches are private TDM copies under §44b UrhG; see [tdm-text-and-data-mining.md](tdm-text-and-data-mining.md) for opt-out checks, retention and what may be shown. Newsletters are not "online" works, so a natural-language reservation in the footer counts.
- Whether newsletters contain personal data (names of staff, the subscriber address) was not assessed.

## Evidence
- [VISION.md](../VISION.md) (Sources, Mail), [ADR 0002](../adr/0002-fetch-listing-concert.md), [mail-providers.md](../research/mail-providers.md)
