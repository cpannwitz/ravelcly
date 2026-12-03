# Eval baseline, 2026-12-03

The first scored run of the eval set (#56), and what it means. It covers the scores, why each low one is low, what Langfuse shows (and can't), and what to do next. Written for whoever works on extraction quality next, by hand or with agents (#71).

**Run:** experiment "Stagepoi eval set", run "source readers · openai/gpt-oss-20b · 2026-12-03T11:34…" (`pnpm evals run`, no flags). Cost: $0.004.

## In short

- Stagepoi **finds** almost every Listing (98%) and gets **dates** right (98%). The core works.
- The low scores have five different causes, and only some are reader bugs:
  1. **Readers that never extract artists or ticket links.** iCal and RSS have no field for them, and several configs don't set one. This is the biggest gap: artists 45%, ticket links 60%.
  2. **A label error.** All 50 Groovestation RSS start times in the labels are one hour early. The reader is right. Start drops from about 96% to 76% because of this alone.
  3. **Label policy questions**: what a "title" includes, whether the Venue's own event page counts as a ticket link, and whether a speaker is an Artist. Readers and labels follow different unwritten rules.
  4. **LLM noise.** The three `html_llm` Sources (gpt-oss-20b) score very differently from one run to the next. A single run doesn't measure them.
  5. **The identity rule.** It merges an artist-less Listing (a bar night, a "Kickermontag") with a real concert on the same evening. All 6 wrong pairs come from this.
- Langfuse shows the **numbers** (scores, tokens, latency, errors), never the **content**, because every input and output is masked to a hash on purpose (`docs/legal/langfuse-cloud.md`). To see *which* Listing went wrong, you have to compare locally (see [Exploring by hand](#exploring-by-hand)).

## What was measured

The eval set holds 13 pinned Fetches from 12 Venues: 249 labelled Listings plus 60 same-Concert pairs (Groovestation's RSS feed against its iCal feed). The labels live in `packages/evals/labels/`. A frontier model (Claude Opus 5.5 via OpenRouter ZDR) drafted them, and the founder corrected them.

`pnpm evals run` does this for each Fetch:

1. It runs the Source's **own reader** (`ical`, `rss`, `json_ld`, `json_api`, `html`, or the LLM extractor for `html_llm`). With `--llm`, it runs the LLM extractor on every Fetch instead.
2. It **classifies is-music** with the pipeline model (gpt-oss-20b) wherever the reader doesn't say.
3. It **pairs** each labelled Listing with an extracted one. A pair is the same date and title first, then the same date, then the same title. A labelled Listing with no partner is "missed" and counts as wrong on every field. An extracted Listing with no partner is "extra"; extras don't lower any percentage.
4. It **scores each field** by exact match after trimming, collapsing whitespace and lowercasing. Artists and ticket links compare as sets. A dash `–` and a hyphen `-` are different characters, so a title that differs only in the dash counts as wrong.

For each pair, it applies the identity rule (`matchConcert`) to the **labelled** facts and then the LLM judge, as dedupe does in production. Extraction errors therefore never count twice.

Code: `packages/evals/src/score.ts` (scoring), `packages/evals/src/evals.ts` (the run).

## Results

### Totals (out of 249 labelled Listings)

| Score | Result | What it measures |
|---|---|---|
| found | 98% | Listings paired with an extracted one |
| date | 98% | Local date |
| is_music | 94% | Music or not, out of the found ones |
| title | 90% | Title, exact |
| url | 89% | The Listing's own page |
| start | 76% | Wall-clock start time, HH:MM |
| ticketUrls | 60% | Set of ticket links |
| **artists** | **45%** | Set of Artist names |
| extra | 5 | Extracted but not labelled (not a percentage) |
| same_concert | 90% | 54 of 60 pairs right, 2 of them via the LLM judge |

### Per Source (% of that Fetch's Listings)

| Source | Reader | Listings | found | title | artists | date | start | url | tickets | is_music |
|---|---|---|---|---|---|---|---|---|---|---|
| groovestation-ical | ical | 86 | 100 | 100 | 57 | 100 | 100 | 100 | **34** | 100 |
| groovestation-rss | rss | 50 | 100 | 100 | 72 | 100 | **0** | 100 | 100 | 90 |
| tante-ju-ical | ical | 23 | 100 | 100 | **0** | 100 | 100 | 100 | 100 | 100 |
| baerenzwinger-json-ld | json_ld | 18 | 100 | 100 | 22 | 100 | 89 | 100 | **11** | 100 |
| hellerau-html-llm | html_llm | 11 | 100 | 55 | **9** | 100 | 100 | 100 | 100 | 100 |
| zentralwerk-html | html | 11 | **73** | **0** | 36 | 73 | 64 | 64 | 73 | 63 |
| veraenderbar-html-llm | html_llm | 10 | 100 | 100 | 90 | 100 | 100 | **0** | **0** | 100 |
| putjatinhaus-json-api | json_api | 10 | 100 | 100 | 20 | 100 | 100 | 100 | 100 | 90 |
| strasse-e-rss | rss | 7 | 100 | 86 | **0** | 100 | 71 | 100 | 43 | 100 |
| altes-wettbuero-html-llm | html_llm | 6 | 100 | **0** | **0** | 100 | 100 | **0** | **0** | 100 |
| objekt-klein-a-html | html | 6 | 100 | 100 | 33 | 100 | 100 | **0** | 83 | 67 |
| wu5-html | html | 6 | 83 | 83 | 83 | 83 | 83 | 83 | 83 | **40** |
| blaue-fabrik-json-api | json_api | 5 | 100 | 100 | **0** | 100 | 100 | 100 | 60 | 100 |

Big Fetches weigh more in the totals: Groovestation's two feeds are 136 of the 249 Listings.

## Why the scores are what they are

To find the causes, the readers were re-run on the pinned Fetches and compared Listing by Listing with the labels. Each cause below is tagged:
- **reader**: the code doesn't do it.
- **label**: the label is wrong.
- **policy**: no written rule, so reader and label disagree.
- **noise**: the LLM varies between runs.
- **rule**: the identity rule.

### Artists: 45%, mostly reader

The labels name Artists for most Listings, usually taken from the title ("Konzert: dreifarbenblau" → `dreifarbenblau`). Most readers return no Artists at all:

- **iCal and RSS never extract Artists**: their formats have no performer field (`readers/ical.ts`, `readers/rss.ts`). That makes tante-ju-ical 0/23, strasse-e-rss 0/7, and most of Groovestation's misses. Groovestation still scores 57–72%, but only because many of its labels have no Artists either (bar nights, parties).
- **`json_api` and `html` read Artists only through a configured path or selector**, and Putjatinhaus, Blaue Fabrik, objekt klein a and Zentralwerk configure none.
- **`json_ld` reads `performer`**, and Bärenzwinger's pages mostly leave it empty (14 of 18 wrong).

About 115 of the 137 misses are this one gap. The rest are missed Listings and LLM differences.

**Policy, too:** some labels name people who aren't performers. Examples: a politician at a talk ("THIELs TREFFEN mit Michael Kretschmer"), an exhibiting artist ("Ausstellung … Nemesis Sopor"), and associations at a street fest. Decide whether non-music events get Artists at all. If they don't, those labels should be `[]`.

### Start: 76%, mostly label

- **groovestation-rss 0/50 is a label error.** The feed's `pubDate` values are real UTC times (`… 18:00:00 GMT`). The reader converts them to Dresden time (19:00 in winter), and that agrees with Groovestation's own iCal feed, which scores 100%. The drafting model copied the GMT time as if it were local, and the review missed it. Correcting those 50 labels raises start to about **96%** (240/249).
- **Bärenzwinger, 2 of 18 an hour late, both in April.** The page's JSON-LD gives `+01:00` for dates in summer time, so the reader computes 20:30 where the venue means 19:30. This looks like the site hard-coding winter time. Check the venue page for those two dates. If that's the case, the fix is in the reader: trust the wall-clock time when the offset doesn't match the zone's offset on that date.
- **strasse-e-rss, 2 of 7 without a start**: those feed items have no time.

### Ticket links: 60%, reader and policy

- **iCal and RSS have no ticket field.** groovestation-ical gets 57 wrong, and strasse-e-rss 4. The labels hold links from Eventim, tixforgigs and similar, so the drafting model found them in the event description.
- **Bärenzwinger, 16 wrong, is policy.** Its JSON-LD `offers.url` is the venue's own event page. The reader takes that as the ticket link, and the labels don't. Decide whether a Venue page with a "tickets" section counts as a ticket link. If it doesn't, the reader should drop an offer URL that equals the Listing's own URL.

### Title: 90%, policy and noise

- **Zentralwerk 0/8 is policy.** The `html` selector takes only the heading ("Sonntags im Foyer"). The labels take heading plus subtitle ("Sonntags im Foyer: Borders Down + 30000 Monkies"). Decide which one the title is. The subtitle often holds the Artists, so it matters for artists as well.
- **Hellerau is policy and noise.** The LLM sometimes glues the subtitle on ("Happy New Earmit dem Nadar Ensemble…") or puts the presenter first.
- **Typography is a scoring question.** The extractor keeps the page's dashes (`–`, `‑`), and the labels have `-`. Normalising dashes and quotes in `norm()` (`score.ts`) would stop counting these as errors. They aren't errors for a reader.

### URL: 89%, reader and noise

- **objekt klein a, 0/6.** The page has no page per event, only anchors (`#routine`). The labels use those anchors, and the reader has no `sourceUrl` selector. Either add one or decide that anchors aren't URLs.
- **The `html_llm` Sources are noise.** gpt-oss-20b sometimes returns no `url` at all: veraenderbar scored 0% in the run and 100% in a re-run, and Hellerau the other way round.

### The three LLM Sources: noise first

The same pinned page through gpt-oss-20b gives very different results from run to run:
- **altes-wettbuero:** in the eval run it found all 6 Listings but got titles, URLs and Artists wrong. In a re-run, all 6 failed with "needs a start or a local date": the model wrote the date in a format `parseVenueTime` can't read. This is the same failure as AZ Conni and Club Paula in **#68**.
- **veraenderbar and hellerau** swap their URL and ticket-link scores between runs.

Until the extractor is steadier (a stricter date format in the schema, temperature 0, a bigger model), compare LLM Sources only over several runs.

### is_music: 94%, not diagnosed

The low ones are wu5-html (2 of 5), zentralwerk-html and objekt-klein-a-html. Here gpt-oss-20b classifies, because those readers don't say. These weren't re-checked. Look at the labels first: a "Barabend" or "Tanztee" is a policy call.

### Same Concert: 90%, rule

All 6 wrong pairs are Listings you labelled as **different**, and the identity rule merged them. In each pair, one side has no Artists ("Kickermontag", "Billard & Bar", "Indie Kisses") and the other is a concert starting within 2 hours on the same evening. `matchConcert` (`packages/core/src/index.ts`) treats an artist-less Listing within the window as a match. That works at a Venue with one event a night. Groovestation often has a bar event and a concert on the same evening. The 2 pairs that went to the judge (two concerts with different Artists, an hour apart) were also merged.

One pair to recheck: "Frohe Weihnachten" (RSS label 15:00, iCal 16:00) is labelled different. With the RSS labels an hour early, it's probably the same.

Possible fix: two Listings with *different* titles and no shared Artist shouldn't match automatically; let them go to the judge, or keep them separate. Check this against the 49 correct same-Concert pairs before changing anything.

### Corrected picture

With the Groovestation RSS labels fixed, and Artists and ticket links set aside as known reader gaps, Stagepoi gets about 98% of dates and 96% of start times right, and over 90% of titles and URLs. The weak spots are Artists, ticket links, the three LLM Sources, and same-evening merges at Venues with several events a night.

## Langfuse: what you can see, and what you can't

### What's in the project

Counts from the API, 2026-11-25 to 2026-12-03:

| What | Count | Where it came from |
|---|---|---|
| `experiment-item-run` traces | 73 | The eval run: 13 Fetches plus 60 pairs, one trace each, environment `sdk-experiment` |
| `invoke_agent anthropic/claude-opus-5.5` | 74 | `pnpm evals draft`: one per labelled Fetch or pair |
| `invoke_agent openai/gpt-oss-20b` | about 96 | Pipeline runs (LLM extractor, is-music, judge) and the eval run's own calls |

Each LLM call is a small tree: an **agent** observation (`invoke_agent <model>`), a **span** (`step 1`), and a **generation** (`chat <model>`). The AI SDK's OpenTelemetry integration creates them. The generation holds model, tokens and latency. In an eval run, the calls an item makes (reader, classifier, judge) sit inside its `experiment-item-run` trace. 15 of them did on 2026-12-03.

### Where to look

These UI names come from the Langfuse docs; check them in the UI.

- **Experiments** (left nav). The runs of "Stagepoi eval set" are here, even without a hosted dataset. Open a run to see its run-level scores: the totals above, plus `listings`, `extra`, `pairs`, `pairs_judged` and `cost_usd`. Its item rows carry each item's scores. Select two runs and **Compare** them side by side; this is how you'll see whether a change helped.
- **Tracing**. Every trace, filterable by **Environment**: `sdk-experiment` for eval items, `default` for pipeline runs and drafting. Open a trace for its observation tree, latency and tokens.
- **Scores**. Every score as a list, filterable by name (`artists`, `same_concert`, …).

### What you'll see, and why it looks empty

- **Inputs and outputs read `{"masked":true,"length":…,"sha256":…}`.** That is deliberate: Source content may not sit unmasked in Langfuse, because the Hobby plan never deletes data (`docs/legal/langfuse-cloud.md`). The hash still identifies an item. An eval item's input is `{"kind":"fetch","fetchId":"<id>"}` or `{"kind":"pair","a":"…","b":"…"}`, serialised as JSON, so hashing those strings locally tells you which trace belongs to which Fetch or pair. That's how the per-Source table above was built.
- **Cost shows $0.** Tokens are recorded, but Langfuse has no price for model names like `openai/gpt-oss-20b` (OpenRouter's IDs). The real cost comes from OpenRouter and is recorded as the run's `cost_usd` score. To see cost per call, either add the models under **Project Settings → Models** (a name regex and per-token prices), or send `costDetails` with each generation.
- **Item scores are per Fetch, not per Listing.** A trace tells you "zentralwerk: title 0%", not which title. The per-Listing view only exists locally.

In short: use Langfuse to see **whether** something changed (compare runs, watch cost, latency and errors over time), and use the local comparison to see **what** changed.

## Exploring by hand

- **Re-run the eval:** `pnpm evals run` uses the Sources' own readers. `pnpm evals run --llm` uses the LLM extractor everywhere. `pnpm evals run --model <openrouter id>` tries another model. Each run is a new experiment run to compare in Langfuse. A full run costs well under a cent with gpt-oss-20b.
- **See which Listing is wrong:** there's no command for this yet. This write-up used a throwaway script that, for each label file:
  1. loads the Fetch from the dev DB,
  2. runs `readListings(readerFor(format, model), …)`,
  3. maps each result through `asLabel`,
  4. pairs results with labels as `scoreFetch` does, and prints label vs. extracted value for each wrong field.

  It prints only facts, never Source text. It's worth turning into `pnpm evals diff [source slug]` (see next steps).
- **Fix a label:** edit the JSON in `packages/evals/labels/fetches/<fetch id>.json`; the file's `source` field names the Source. Keep `"reviewed": true`. Labels hold only facts Stagepoi may publish, never descriptions (ADR 0005).
- **Pairs** live in `labels/pairs.json` as `<fetch id>#<key>`. The `key` is the Listing's `key` in its label file.

## Next steps, by gain per effort

| # | Step | Kind | Effort | Expected gain |
|---|---|---|---|---|
| 1 | Fix the 50 Groovestation RSS start labels (+1 h) and recheck "Frohe Weihnachten" | label | 15 min by hand | start 76 → ~96% |
| 2 | Write a short labelling guide: title = heading + subtitle?, the Venue page as ticket link?, Artists for non-music events?, anchors as URLs? Then align labels and readers with it | policy | 1 h decisions, then label edits | Clears most title, URL and ticket "errors" that are only disagreements |
| 3 | Normalise dashes and quotes in the scorer's `norm()` | scoring | tiny | Title for LLM Sources |
| 4 | `pnpm evals diff [slug]`: per-Listing differences, as above | tooling | small | Makes every later step quicker |
| 5 | Artists for readers without a performer field: an LLM pass over title (and description) like the is-music classifier, or per-Source title patterns in config | reader | medium | artists 45 → likely 80%+; also helps same-Concert |
| 6 | Steadier LLM extractor: a stricter date format in the schema (fixes #68 as well), temperature 0, and a comparison of gpt-oss-20b with a bigger model via `--model` | reader | small to medium | The 3 LLM Sources, plus AZ Conni and Club Paula |
| 7 | Identity rule: no automatic match between different titles without a shared Artist | rule | small code, careful check | same_concert 90 → ~100% on this set |
| 8 | Ticket links from iCal and RSS descriptions (links to known ticket shops) | reader | medium | tickets 60 → ~85% |
| 9 | Bärenzwinger summer-time offset, after checking the venue page | reader | small | 2 Listings |
| 10 | Model prices in Langfuse (Project Settings → Models) | Langfuse | 10 min | Cost per call visible |

Do 1–4 first: they're cheap, and without them the numbers mix reader errors with label and scoring noise. After that, each code change is one `pnpm evals run` and one Langfuse comparison.

The eval set is also small for some Sources (5–7 Listings), so one Listing moves a Source's score by 15–20 points. As more Venues get readers, pin and label more Fetches.
