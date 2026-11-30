# Text and data mining (§44b UrhG, Art. 4 DSM Directive) for raw Fetches

- **Status:** `allowed` for private raw Fetches as TDM working copies (venue pages, newsletter emails), deleted when no longer needed; extracted facts `allowed: open`; never for republishing Source text or images
- **Last checked:** 2026-11-29 · **Recheck by:** 2027-05-29 (+6 months), and sooner once the BGH rules in Kneschke v LAION (see doubts)

## What we use it for
ADR 0002/0005: Stagepoi fetches venue pages and receives venue newsletters, keeps the raw Fetch privately (DB or gitignored `evals/fixtures/`), extracts Concert facts with parsers and LLMs (incl. embeddings), and runs evals against stored Fetches. The app shows extracted facts, its own summaries and a source link, never the Source's text or images. This file is the legal basis ADR 0005 cites.

## The law (primary text, read 2026-11-29)

- **§44b(1) UrhG** (definition): "Text und Data Mining ist die automatisierte Analyse von einzelnen oder mehreren digitalen oder digitalisierten Werken, um daraus Informationen insbesondere über Muster, Trends und Korrelationen zu gewinnen." ([gesetze-im-internet.de](https://www.gesetze-im-internet.de/urhg/__44b.html))
- **§44b(2)**: "Zulässig sind Vervielfältigungen von rechtmäßig zugänglichen Werken für das Text und Data Mining. Die Vervielfältigungen sind zu löschen, wenn sie für das Text und Data Mining nicht mehr erforderlich sind."
- **§44b(3)**: "Nutzungen nach Absatz 2 Satz 1 sind nur zulässig, wenn der Rechtsinhaber sich diese nicht vorbehalten hat. Ein Nutzungsvorbehalt bei online zugänglichen Werken ist nur dann wirksam, wenn er in maschinenlesbarer Form erfolgt."
- **Art. 4 Directive (EU) 2019/790** ([EUR-Lex](https://eur-lex.europa.eu/eli/dir/2019/790/oj/eng)): the exception covers "reproductions and extractions of lawfully accessible works and other subject matter", explicitly including the database right ("Article 5(a) and Article 7(1) of Directive 96/9/EC"); copies "may be retained for as long as is necessary for the purposes of text and data mining" (Art. 4(2)); it applies only if use "has not been expressly reserved by their rightholders in an appropriate manner, such as machine-readable means in the case of content made publicly available online" (Art. 4(3)). Art. 2(2): TDM is "any automated analytical technique aimed at analysing text and data in digital form in order to generate information".
- **Recital 18**: "it should only be considered appropriate to reserve those rights by the use of machine-readable means, including metadata and terms and conditions of a website or a service. … In other cases, it can be appropriate to reserve the rights by other means, such as contractual agreements or a unilateral declaration."
- **Art. 7(1)**: only contract terms contrary to Arts. 3, 5 and 6 are unenforceable. **Art. 4 is not protected against contracts**: a binding contract (e.g. accepted site terms) can exclude commercial-style TDM. Art. 7(2): the three-step test (Art. 5(5) InfoSoc Directive) applies.
- **Databases, §87c(1) Nr. 4 UrhG**: "Die Vervielfältigung eines nach Art oder Umfang wesentlichen Teils einer Datenbank ist zulässig … 4. zu Zwecken des Text und Data Mining gemäß § 44b" ([§87c](https://www.gesetze-im-internet.de/urhg/__87c.html)). It covers **reproduction only**, not "Verbreitung" or "öffentliche Wiedergabe" (compare §87c(2)). §87b(1) also catches "wiederholte und systematische" use of insubstantial parts that conflicts with normal exploitation ([§87b](https://www.gesetze-im-internet.de/urhg/__87b.html)).
- **§60d** (TDM for scientific research, no opt-out) needs "wissenschaftliche Forschung"; beneficiaries are research organisations, cultural heritage institutions and "einzelne Forscher, sofern sie nicht kommerzielle Zwecke verfolgen" (§60d(3) Nr. 2) ([§60d](https://www.gesetze-im-internet.de/urhg/__60d.html)). **A hobby app that serves users is product development, not scientific research. Don't rely on §60d** **[interpretation]**.
- **§44a** (temporary copies) covers only transient copies with no "eigenständige wirtschaftliche Bedeutung". It doesn't cover stored Fetches.

## Court decisions

| Court, date, file no. | Holding relevant to us | Source |
|---|---|---|
| LG Hamburg, 2024-09-27, 310 O 227/23 (Kneschke v LAION) | Downloading images to build a dataset was TDM, covered by §60d. Obiter: a natural-language reservation in site terms *can* be "machine-readable" | [LTO](https://www.lto.de/recht/hintergruende/h/kuenstliche-intelligenz-ki-urheberrecht-text-data-mining-lg-hamburg-310o22723), [EU IP Helpdesk](https://intellectual-property-helpdesk.ec.europa.eu/news-events/news/data-mining-and-eu-copyright-legal-framework-laion-decision-2024-10-15_en) (secondary) |
| OLG Hamburg, 2025-12-10, 5 U 104/24 (appeal dismissed) | §44b and §60d cover dataset creation. **A natural-language reservation in terms of use was not machine-readable**: "Es reichte nicht aus, dass der Text maschinell erfasst werden kann. Es wäre erforderlich gewesen, dass er maschinell und automatisiert erkannt und verstanden werden kann." The user must prove compliance. Revision to the BGH admitted | [heise](https://heise.de/-11111575), [Morgan Lewis 2026-06](https://www.morganlewis.com/de/pubs/2026/06/ai-and-copyright-judicial-landscape-in-germany) (secondary; judgment text not read) |
| BGH, I ZR 281/25 (Revision) | Hearing reported for 2026-09-03; the senate signalled a possible CJEU referral. **No decision or referral found as of 2026-11-29** [unverified] | [beck-aktuell 2026-09-03](https://www.beck-aktuell.de/heute-im-recht/rechtsgeschehen/bgh-ki-training-urheberrecht-fotografie-2026-09-03); file no. per Morgan Lewis only |
| LG München I, 2025-11-11, 42 O 14139/24 (GEMA v OpenAI) | TDM covers analysis, not works "gespeichert oder memorisiert" in a model; memorised lyrics in model weights are reproductions. Appeal OLG München 6 U 3662/25 e pending | Morgan Lewis (secondary) |
| CJEU, C-203/02 *British Horseracing Board*, 2004-11-09 | Investment in *creating* data (e.g. fixture lists) doesn't count for the database right; only obtaining, verifying, presenting | [curia](https://curia.europa.eu/juris/liste.jsf?num=C-203/02) (from memory, not re-read) |
| CJEU, C-762/19 *CV-Online Latvia*, 2021-06-03 | A meta-search engine's extraction/re-use infringes only if it harms the maker's investment | [curia](https://curia.europa.eu/juris/liste.jsf?num=C-762/19) (from memory, not re-read) |

## What counts as a machine-readable reservation
- **Clearly yes**: W3C TDM Reservation Protocol (TDMRep, Community Group Final Report 2024-05-10, not a W3C standard): `/.well-known/tdmrep.json`, HTTP header `tdm-reservation: 1`, `<meta name="tdm-reservation" content="1">`; `tdm-reservation = 1` means "TDM rights are reserved" ([spec](https://www.w3.org/community/reports/tdmrep/CG-FINAL-tdmrep-20240510/)).
- **Very likely yes**: a robots.txt `Disallow` that matches our User-Agent or `*` for the path. It is machine-readable, though it addresses crawling, not TDM as such **[interpretation; not decided by a court]**.
- **Treat as yes** (non-standard): `ai.txt`, `noai` in meta robots / `X-Robots-Tag`, IETF AI-preferences signals (`Content-Usage` in robots.txt; status of the IETF AIPREF drafts not checked **[unverified]**).
- **Contested**: natural-language clauses in terms, Impressum or footer ("Text and Data Mining vorbehalten"). OLG Hamburg says not effective for online works; the BGH may decide otherwise. **Stagepoi honours them anyway** (ADR 0005 politeness and lowest risk).
- **Newsletters are not "online zugänglich"**: §44b(3) sentence 2 (machine-readability) doesn't apply. Any reservation counts, incl. natural language in the email footer or the subscription terms, and a "unilateral declaration" (Recital 18) **[interpretation]**.

## Allowed **[interpretation]**
- Fetching a public venue page (no login, paywall or CAPTCHA bypassed) or a newsletter we subscribed to: both "rechtmäßig zugänglich".
- Storing the raw Fetch privately and running parsers, LLM extraction, embeddings and evals on it: all of this is automated analysis "um Informationen … zu gewinnen". §44b has no non-commercial condition, so it covers Stagepoi even if it is later monetised.
- Sending a Fetch to an LLM API for extraction: a further TDM copy made on our behalf. Only with a processor that doesn't train on or keep the input (see [google-gemini.md](google-gemini.md)).
- Keeping Fetches as long as extraction or evals need them (Art. 4(2) "as long as is necessary"). A pinned eval set that measures the extractor is part of the TDM purpose; an archive "just in case" is not.
- Storing and showing extracted facts (title, Artists, date, Venue, prices, links). Facts are not works. A single venue's own programme is probably not a protected database, because its investment goes into *creating* the events (BHB) **[interpretation]**.

## Forbidden / restricted
- Fetching, or keeping, any page after an opt-out (see the list above); delete existing Fetches of that Source. Check robots.txt and TDMRep before each fetch; scan newsletter footers once per sender.
- Showing, sharing, committing or publishing Fetches, description text or images: TDM covers reproduction for analysis only; Recital 18: "Other uses should not be affected". §87c(1) also covers reproduction, not "öffentliche Wiedergabe".
- Stagepoi summaries that closely paraphrase the Source's description (a possible Bearbeitung, §23 UrhG). Generate them from extracted facts, not by rewriting the text.
- Training or fine-tuning a model on Fetches (GEMA v OpenAI: memorisation is reproduction outside TDM).
- Breaching a site's terms that we have accepted (Art. 7(1) doesn't protect Art. 4 against contracts). Never log in or click "accept" on a Source.
- Systematic, repeated extraction from an **aggregator's** database (SAX, city calendar): §87b(1) sentence 2; see [sax-cybersax.md](sax-cybersax.md).
- Relying on §60d (no research) or §53 private copying (the app serves others).

## What we may store
- **Private, TDM-only**: the raw Fetch (HTML, `.ics`, JSON, `.eml`) with `fetched_at`, the opt-out check result, and a deletion date. Suggested defaults **[recommendation]**: unpinned Fetches deleted after 90 days or once superseded; pinned eval fixtures reviewed every 6 months and deleted when the Source opts out or the extractor for it is retired; embeddings of raw text deleted together with their Fetch.
- **open**: extracted facts, Stagepoi's own summaries generated from facts, source URL, poster URL (linked, never downloaded).
- Newsletters may contain personal data (staff names, our subscriber address): GDPR applies separately.

## Open doubts / unverified
- **BGH I ZR 281/25 pending** (possible CJEU referral): it may decide whether natural-language reservations count. Our policy of honouring them makes the outcome low-impact.
- Whether eval fixtures kept for months are "erforderlich" is untested in court. Keep the set small and documented.
- Whether embeddings of protected text are reproductions is not decided; we treat them like Fetches.
- OLG Hamburg, LG München I and LG Hamburg judgment texts were not read; holdings come from press and law-firm summaries. CJEU cases cited from memory.
- AI Act Art. 53(1)(c) (respecting opt-outs) binds providers of general-purpose AI models, not Stagepoi; not re-read.

## Evidence
- Primary: [§44b](https://www.gesetze-im-internet.de/urhg/__44b.html), [§60d](https://www.gesetze-im-internet.de/urhg/__60d.html), [§87b](https://www.gesetze-im-internet.de/urhg/__87b.html), [§87c](https://www.gesetze-im-internet.de/urhg/__87c.html), [§44a](https://www.gesetze-im-internet.de/urhg/__44a.html), [Directive (EU) 2019/790](https://eur-lex.europa.eu/eli/dir/2019/790/oj/eng) Arts. 2, 4, 7, Recital 18, [TDMRep](https://www.w3.org/community/reports/tdmrep/CG-FINAL-tdmrep-20240510/) (all read 2026-11-29)
- Secondary: court summaries linked in the table
- [ADR 0002](../adr/0002-fetch-listing-concert.md), [ADR 0005](../adr/0005-data-allowlist-non-commercial.md), [venue-websites.md](venue-websites.md), [venue-newsletters.md](venue-newsletters.md)
