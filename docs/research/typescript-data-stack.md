# TypeScript data stack: research notes

Researched 2026-11-27. Each claim cites the source that owns it: the npm registry (`registry.npmjs.org/<pkg>`, read for dist-tags and publish times), GitHub releases or issue search (read with `gh` on 2026-11-27), or official docs. Dates in parentheses are publish dates. **[unverified]** marks anything I could not confirm against a primary source. Issue counts are snapshots taken on 2026-11-27 and move daily.

## TL;DR

- **Drizzle: your Aug 2026 impression holds up.** The stable line (`drizzle-orm` 0.45.4, `drizzle-kit` 0.31.11) is in maintenance. v1 has been in pre-release since 2025-11-03 and is now at `1.0.0-rc.6` (2026-11-20). Each RC still ships long lists of breaking changes (rc.5 tags 24 of them). No releases at all came out between rc.4 (2026-06-27) and 0.45.3 (2026-09-21), which is the window when you tried it. The repo has 1,405 open issues, 517 of them labelled `bug`, and 9 open drizzle-kit bugs filed since 2026-08-01 involve push/migrate drift or silent failure. The project is active, though: rc.5 fixed about 25 kit bugs.
- **Recommendation: Kysely 0.29 + `pg` + Kysely's built-in `Migrator` (through `kysely-ctl`), with types from `kysely-codegen`.** Kysely is also pre-1.0, but its breaking changes are small and rare (0.29's only listed break moved the migration imports). Releases are steady, it has 30 open bugs, and it does no schema diffing, so there is no diff engine to drift. You write migrations by hand.
- **Runtime: Node 26 LTS** ("Lithium", Active LTS since 2026-10-28), which strips TypeScript types natively (Stable). Bun 1.4.5 runs most of this stack. Langfuse v6 and the AI SDK only state Node 22+, OpenTelemetry HTTP instrumentation has open Bun bugs, and Playwright under Bun is new (1.65) and has caveats. The gain is too small to justify those risks.
- **Deno is not discontinued yet, but it is winding down.** The team joined Cloudflare on 2026-10-09: one more year of monthly bug-fix and security releases, then "we will end our development of the Deno runtime." Deno Deploy shuts down six months after the announcement. Don't build on it.
- **Monorepo: plain pnpm workspaces, no Turborepo or Nx** until a frontend build makes caching worth it.
- **Small picks:** cheerio, node-ical, feedsmith (not rss-parser, which has had no release since 2023), Zod 4, imapflow, robots-parser, p-limit (not bottleneck, which has had no release since 2019).

---

## 1. Drizzle ORM: current state

### Versions (npm dist-tags, read 2026-11-27) [1][2]

| Tag | drizzle-orm | drizzle-kit |
|---|---|---|
| `latest` (stable 0.x) | 0.45.4 (2026-10-08) | 0.31.11 (2026-09-21) |
| `beta` | 1.0.0-beta.22 (2026-04-16) | 1.0.0-beta.22 |
| `rc` | **1.0.0-rc.6 (2026-11-20)** | 1.0.0-rc.6 |

The official upgrade guide tells users to install `drizzle-orm@rc` / `drizzle-kit@rc` to get v1 [3]. v1 is therefore not stable. The roadmap page gives no 1.0 date [4].

### 2026 release cadence (npm publish times) [1]

- 0.x stable: 0.45.2 (2026-03-27), 0.45.3 (2026-09-21), 0.45.4 (2026-10-08). Three patch releases in 11 months.
- v1: beta.19 to beta.24 (2026-03-23 to 2026-04-30), rc.1 (2026-04-30), rc.2 (05-05), rc.3 (05-18), rc.4 (06-27), rc.5 (10-21), rc.6 (11-20).
- **Neither line shipped anything between 2026-06-27 and 2026-09-21.** Anyone who hit a bug in July to September 2026 waited about three months for any fix.

### Breaking changes in the RCs (GitHub release notes) [5][6]

- **rc.5 (2026-10-21)** lists 24 `[BREAKING]` items. They include `postgres-js` parsers that broke the driver's own serialisers for `timestamptz`/`timestamp`/`date`/`json`/`jsonb` (fixes #3171, #4426, #5789), `undefined` in RQB `where` now throwing, `withReplicas` now routing everything to the primary, and RQBv2 switching to a new query-build strategy for Postgres to fix slow plans.
- **rc.6 (2026-11-20)** has a "Breaking changes" section. Drivers no longer configure output decoding, and codecs replace that. The Postgres snapshot format moves to v10. drizzle-kit becomes **ESM-only** and needs Node `^20.19.0 || >=22.12.0`.
- Takeaway: the RC line is still changing core behaviour (type decoding, JSON params, snapshot format). For you that means a migration chore on every RC bump.

### drizzle-kit (migrations) issues

- rc.5 adds **incremental snapshots** ("FINALLY") and lists about 25 kit fixes. Examples: `drizzle-kit generates DROP COLUMN before DROP INDEX causing PostgreSQL error 42704` (#6045), and false-positive schema changes for default values (#5569) [5].
- Open drizzle-kit bugs filed since 2026-08-01 include (GitHub, open on 2026-11-27) [7]:
  - #6192 (2026-08-27) "drizzle-kit push swallows every execution error and exits 0, silently skipping the remaining statements"
  - #6121 (2026-08-10) "drizzle-kit migrate exits 1 with no visible error message"
  - #6078 / #6193 (2026-08) composite-PK column order introspected non-deterministically, giving phantom drift
  - #6079, #6256, #6386 (2026-08 to 2026-09) indexes dropped and rebuilt on every `push` (pg)
  - #6214 (2026-08-31) `pull` truncates `NOT VALID` check constraints
- Most of these hit `push` and `pull` (diff and introspection). `generate` + `migrate` with reviewed SQL files avoids most of them. That still leaves you depending on the diff engine.

### Issue trends (GitHub search, 2026-11-27) [7]

- Open issues: **1,405**. Open `bug`: **517**. Open `bug` + `priority`: **181**. Open `bug` + `db/postgres`: **52**. Open `bug` + `drizzle/kit`: **114**.
- Issues opened/closed per month: 2026-01: 79/364 (a large triage sweep). 2026-03: 51/35. 2026-05: 56/12. 2026-07: 44/32. 2026-08: 57/24. 2026-09: 44/57. 2026-10: 61/98. 2026-11 (to date): 75/15. Inflow is steady at 45 to 75 a month. Closures come in batches around releases.

**Fair summary:** Drizzle is well funded and active, and v1 is clearly converging (codecs, incremental snapshots, many fixes). It is still a release candidate that breaks core behaviour between RCs, the stable 0.x line gets few fixes, and the migration tool's diff engine has a long tail of Postgres drift bugs. Revisit it once 1.0.0 ships and has gone a couple of months without breaking patches.

## 2. Alternatives for Postgres access + migrations

| Option | Current version (npm) | Stability signals | Migrations | Fit for Stagepoi |
|---|---|---|---|---|
| **Kysely** (query builder) | 0.29.9 latest; 0.28.20 maintained; 0.30.0-beta.2 next (2026-09-14) [8] | 0.29.0 (2026-05-08). The only breaking change it lists: migration exports moved to `kysely/migration` [9]. Patches roughly every 2 weeks, with both lines patched the same day (2026-11-12) [9]. 179 open issues, 30 `bug` [7] | Built-in `Migrator` (TS up/down files, no diffing). CLI: `kysely-ctl` 0.22.0 (2026-10-19), repo active 2026-11-25 [8] | **Recommended** |
| kysely-codegen (types from a live DB) | 0.20.0 (2026-02-16). Peer `kysely >=0.27 <1.0` [8] | Repo last pushed 2026-02-16, 86 open issues. **[unverified: tested against 0.29]**. Alternatives: `kanel-kysely` 4.0.1 (2026-11-11), `prisma-kysely` 3.2.2 (2026-11-25) [8] | n/a | Use it, or hand-write the `DB` interface |
| **Prisma** | `@prisma/client` latest **7.10.1** (2026-10-19). The npm `prisma` CLI package's `latest` tag points at **8.0.0-rc.36** (2026-11-26), while GitHub marks 7.10.1 as Latest [10][11] | 7.0.0 (2025-11-19) made the **Rust-free, ESM `prisma-client`** the default and **requires a driver adapter** (`@prisma/adapter-pg`) or Accelerate [12]. Prisma 8 is a large rework still in RC, with breaking changes in every RC (rc.25: `pg` becomes a peer dependency, config type renamed, new `db.orm.public.<Model>` client form) [13]. The mismatched `latest` tag could install an RC CLI next to a v7 client **[observed on npm; intent unverified]** | Prisma Migrate (diff-based, shadow DB). 7.10.1 fixed a bug where `migrate diff` **dropped the real schema** when the shadow URL equalled the main URL [11] | No. A major rewrite is under way |
| **MikroORM** | 7.2.12 latest (2026-11-25), 6.6.19 still maintained [8][14] | v7.0.0 stable since 2026-03-11, frequent patches [8] | Diff-based migrator | Too heavy (unit of work, entities) for an insert/upsert pipeline |
| **Plain SQL: `postgres` (postgres.js)** | 4.1.1 (2026-11-11) [8] | Runs on Node 18+, Bun and Workers. Publishes diagnostics channels for tracing [15] | Bring your own | Good. Kysely can sit on it via `kysely-postgres-js` 5.1.0 (2026-11-06) [8] |
| **Plain SQL: `pg`** (node-postgres) | 8.23.1 (2026-09-30) [8] | Mature. README names Bun, Deno and Cloudflare support [16] | Bring your own | Good. Kysely's built-in `PostgresDialect` uses it |
| node-pg-migrate | 9.0.0 (2026-07-17); 10.0.0-alpha.7 [8][17] | v9 had several `fix!` breaks plus jiti support [17] | JS/TS migration DSL | Fine standalone choice |
| dbmate | 2.38.2 (2026-11-19) [18] | Go binary, plain SQL up/down files, frequent releases | SQL files | Good if you want SQL files and no TS |
| graphile-migrate | 1.4.1 latest (2022-12-20); 2.0.0-rc.6 (2026-10-14) [8] | v2 has been an RC since 2024 | SQL, forward-only | Stalled; skip |
| Atlas | v1.4.0 (2026-11-17) [19] | Declarative schema diffing. **[unverified: which features need a paid or registered account]** | Declarative + versioned | Overkill |

Also notable in 2026: TypeORM shipped 1.0 (InfoQ, 2026-06 **[secondary source]**). TypeScript 7.0.2 (Go-native compiler) is `latest` since 2026-07-08 [8]. Type-heavy libraries such as Drizzle and Kysely benefit from its faster checking.

### Recommendation

**Kysely 0.29 + `pg` + Kysely `Migrator` via `kysely-ctl` + `kysely-codegen` for the `DB` types.**

- Plain-SQL mental model. The pipeline is mostly `INSERT ... ON CONFLICT` upserts and dedupe queries, which Kysely expresses directly (or through `sql```) with full types.
- Migrations are hand-written TS files run in order. Nothing diffs or introspects, so the drizzle-kit failure class cannot happen.
- Small surface, one dependency, and slow, mild breaking changes. Backend and MCP server packages can share the same `db` module later.
- Risk: still 0.x, so pin minors. kysely-codegen's upkeep is slow; if it breaks, hand-write the interface or switch to kanel-kysely.
- Runner-up: `postgres` (postgres.js) tagged templates + dbmate. Even leaner, but you lose typed result rows.

## 3. Runtime

### Node.js [20][21]

| Line | Status on 2026-11-27 | EOL |
|---|---|---|
| **26.x "Lithium"** (26.13.1, 2026-11-10) | **Active LTS since 2026-10-28** | 2029-04-30 |
| 24.x "Krypton" (24.22.3) | Maintenance since 2026-10-20 | 2028-04-30 |
| 22.x "Jod" (22.23.5) | Maintenance | 2027-04-30 |
| 27 | Alpha since 2026-10-28, release 2027-04-22 | n/a |

Node 26 docs: "Type stripping is enabled by default", Stability 2 (Stable) [22]. `node src/cli.ts` works without tsx (tsx 4.23.15 remains an option [8]).

### Bun

- Latest **1.4.5** (2026-11-19). Releases roughly every 2 to 5 weeks [23]. 1,627 open `bug` issues [7].
- The compatibility page targets Node.js v26. Most modules are green, with partial `tls`, `child_process`, `worker_threads` and `async_hooks` (`createHook` is a stub, async IDs are always 0), `module` (no `registerHooks`) and `test` [24].

| Dependency | On Bun? | Evidence |
|---|---|---|
| Kysely / `pg` / postgres.js | Yes | pg README names Bun [16]. postgres.js lists Bun as a runtime [15] |
| Drizzle | Yes (has `bun-sql` drivers) | Open Bun issues are about `bun check` type errors, not runtime [7]. Bun's own SQL double-encodes json/jsonb on PG 18 (#28819, open) [7] |
| Playwright 1.65.1 (2026-11-13) | **New, with caveats.** 1.65 release notes: test runner "now runs under Bun", CI on Bun 1.4.3. No watch mode, no custom ESM loaders, no async stack frames [25] | Open: `recordHar` deadlocks the event loop on Bun (#30652, 2026-05-14) [7]. Library use for scraping **[unverified separately]** |
| Vercel AI SDK `ai` 7.0.183 | Probably | `engines.node >=22`. README names Node.js only [8][26]. **[unverified: official Bun support statement]** |
| Langfuse JS v6 (`@langfuse/tracing` 6.1.1) / OpenTelemetry | **Risky** | README: "v6 needs Node.js 22 or newer", no Bun mention [27]. Open Bun issues: OTel http/express instrumentation broken (#26536, 2026-01-28). `https.Server` change in 1.4.4 drops OTel HTTP server spans (#46567, 2026-10-23) [7] |
| pg-boss 12.40.0 | Yes | README: "Node 22.12 or higher, or Bun" [28] |
| MCP TS SDK | Yes | README: runs on Node.js, Bun and Deno. Note: the split v2 packages `@modelcontextprotocol/server` / `client` 2.4.0 (2026-10-23) now exist next to `@modelcontextprotocol/sdk` 1.32.2 [8][29] |
| imapflow 2.12.2 | Yes | README: ESM build "runs on Bun (tested against the latest release)" [30] |
| Vitest 5.1.2 | Use it as a tool, on Node | Docs: requires Node >=22.12, and with Bun use `bun run test`, not `bun test`, which is Bun's own runner [31]. `bun test`'s Vitest shim is missing about 70 API members (#40990) [7] |

**Verdict:** Node 26 LTS + pnpm. Bun would mostly work, but LLM observability (Langfuse/OTel) is the weakest link, and you want that working. Bun's main advantages (fast start, built-in TS) matter little for cron jobs now that Node strips types itself.

### Deno: winding down, not gone (yet)

- Deno 2.9.8 (2026-10-21) is the latest release, and the repo is not archived (last push 2026-11-17) [32].
- deno.com/blog/cloudflare, "Deno is joining Cloudflare" (2026-10-09) [33]:
  - "We will support the Deno runtime for another year with monthly releases containing bug fixes and security updates."
  - "After that year we will end our development of the Deno runtime."
  - "Deno will remain open source, and we welcome others who want to continue its development."
  - "Deno Deploy will continue operating for six months before shutting down."
  - "JSR will continue operating, with its infrastructure moving to Cloudflare."
- So you are effectively right: maintenance-only until about Oct 2027, then no first-party development. Don't start on it.

## 4. Monorepo

- pnpm 12.23.0 (2026-11-22) [8]. Its workspaces give `workspace:*` links, `--filter` and catalogs for shared versions.
- Turborepo 2.11.13 (2026-11-18) and Nx 24.1.0 (2026-11-27) are both active [8]. Their value is task caching and dependency-ordered builds. A pipeline + backend + MCP server compiled by `tsc` (or not compiled at all, thanks to type stripping) has little to cache.
- **Lean recommendation:** start as a single package. Split into `pnpm-workspace.yaml` with `packages/db`, `apps/pipeline`, `apps/mcp` when the second consumer of the DB module actually exists. Add Turborepo (it drops in on top of pnpm workspaces) only when a frontend build makes CI slow. Skip Nx.
- Caveat: with type stripping you can't use TS `paths` aliases or `enum` without a build step **[per Node docs' erasable-syntax rule; check before relying on it]**. Use workspace packages with `exports` instead.

## 5. Supporting picks (npm, 2026-11-27) [8]

| Need | Pick | Version / date | Notes |
|---|---|---|---|
| HTML parsing | **cheerio** | 1.2.0 (2026-01-23) | jQuery-style selectors over parse5/htmlparser2. That is all static venue pages need. linkedom 0.18.15 (2026-11-01) if you need DOM APIs. happy-dom 21.0.4 (2026-10-20) is a test-DOM; skip it. |
| iCal | **node-ical** | 0.27.6 (2026-11-08) | Active, Node-oriented, expands RRULEs. ical.js 2.2.1 has had no release since 2025-08-08, but is a solid Mozilla-backed fallback. |
| RSS/Atom | **feedsmith** | 3.1.0 (2026-11-18) | Active (3.0.0 on 2026-09-18). **rss-parser 3.13.0 last published 2023-04-11.** |
| Validation | **Zod 4** | 4.6.7 (2026-10-12) | The AI SDK peer is `zod ^3.25.76 \|\| ^4.1.8` and the MCP SDK peer is `zod ^3.25 \|\| ^4.0` [8], so Zod avoids a second schema library. Valibot 1.5.0 (2026-09-09) and ArkType 2.2.10 (3.0.0-rc.12, 2026-11-26) are fine but add nothing here. |
| IMAP | **imapflow** | 2.12.2 (2026-11-20) | Node 20+, Bun-tested [30] |
| robots.txt | **robots-parser** | 3.1.2 (2026-11-26) | Revived after 3.0.1 (2023-02-21): three releases in 2026-11. **[unverified: changelog contents]** |
| Concurrency/politeness | **p-limit** | 7.3.3 (2026-09-18) | Plus a per-host delay, which is a few lines of code. bottleneck 2.19.5 last published 2019-08-03. |
| Job queue (later) | pg-boss | 12.40.0 (2026-11-25) | Postgres-native, so no Redis. Not needed while cron drives the pipeline. |

## Recommended stack

Node 26 LTS · pnpm (single package now, workspaces later) · TypeScript run through Node type stripping (TS 7 for `tsc --noEmit`) · Postgres via **Kysely 0.29 + pg**, migrations with Kysely `Migrator`/`kysely-ctl`, types via kysely-codegen · Zod 4 · cheerio · node-ical · feedsmith · imapflow · robots-parser + p-limit · Vitest 5 · Playwright only when a site needs JS · AI SDK 7 + Langfuse v6 (OTel) · MCP SDK later.

## Sources

1. npm registry, `drizzle-orm`: https://registry.npmjs.org/drizzle-orm (read 2026-11-27)
2. npm registry, `drizzle-kit`: https://registry.npmjs.org/drizzle-kit (read 2026-11-27)
3. Drizzle, "Upgrading to Drizzle v1": https://orm.drizzle.team/docs/upgrade-v1 (read via search snippet, 2026-11-27)
4. Drizzle roadmap: https://orm.drizzle.team/roadmap (read 2026-11-27)
5. Drizzle release v1.0.0-rc.5 (2026-10-21): https://github.com/drizzle-team/drizzle-orm/releases/tag/v1.0.0-rc.5
6. Drizzle release v1.0.0-rc.6 (2026-11-20): https://github.com/drizzle-team/drizzle-orm/releases/tag/v1.0.0-rc.6
7. GitHub issue search via `gh api search/issues` on 2026-11-27 (drizzle-team/drizzle-orm, kysely-org/kysely, oven-sh/bun, vitest-dev/vitest, langfuse/langfuse-js)
8. npm registry entries for each named package (dist-tags, `time`, `engines`, `peerDependencies`), read 2026-11-27
9. Kysely releases: https://github.com/kysely-org/kysely/releases (v0.29.0 2026-05-08, v0.29.9 2026-11-12)
10. npm registry, `prisma` and `@prisma/client` (read 2026-11-27)
11. Prisma 7.10.1 release (2026-10-19): https://github.com/prisma/prisma/releases/tag/7.10.1
12. Prisma 7.0.0 release (2025-11-19): https://github.com/prisma/prisma/releases/tag/7.0.0
13. Prisma v8.0.0-rc.25 release (2026-11-23): https://github.com/prisma/prisma/releases/tag/v8.0.0-rc.25
14. MikroORM releases: https://github.com/mikro-orm/mikro-orm/releases
15. postgres.js README: https://github.com/porsager/postgres
16. node-postgres README: https://github.com/brianc/node-postgres
17. node-pg-migrate v9.0.0 release: https://github.com/salsita/node-pg-migrate/releases/tag/v9.0.0
18. dbmate releases: https://github.com/amacneil/dbmate/releases
19. Atlas releases: https://github.com/ariga/atlas/releases
20. Node.js release index: https://nodejs.org/dist/index.json
21. Node.js release schedule: https://github.com/nodejs/Release/blob/main/schedule.json
22. Node.js v26 docs, TypeScript: https://github.com/nodejs/node/blob/v26.x/doc/api/typescript.md
23. Bun releases: https://github.com/oven-sh/bun/releases
24. Bun Node.js compatibility: https://bun.com/docs/runtime/nodejs-compat (read 2026-11-27, page shows v1.4.5)
25. Playwright release notes (JS), Version 1.65: https://github.com/microsoft/playwright/blob/main/docs/src/release-notes-js.md
26. Vercel AI SDK README: https://github.com/vercel/ai
27. Langfuse JS README: https://github.com/langfuse/langfuse-js
28. pg-boss README: https://github.com/timgit/pg-boss
29. MCP TypeScript SDK README: https://github.com/modelcontextprotocol/typescript-sdk
30. imapflow README: https://github.com/postalsys/imapflow
31. Vitest guide: https://github.com/vitest-dev/vitest/blob/main/docs/guide/index.md
32. Deno releases: https://github.com/denoland/deno/releases
33. Deno blog, "Deno is joining Cloudflare" (2026-10-09): https://deno.com/blog/cloudflare
