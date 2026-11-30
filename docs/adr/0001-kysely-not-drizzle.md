# Kysely with hand-written migrations, not Drizzle

We use Kysely (with `pg`) and hand-written SQL migrations run by Kysely's own migrator, with types generated from the database. Drizzle was the obvious alternative, but as of November 2026 its stable 0.45 line barely moves, v1 has been a release candidate for a year with large breaking changes, and drizzle-kit has open bugs where migrations drift or fail silently (see `docs/research/typescript-data-stack.md`). Kysely is pre-1.0 too, but its breaking changes are small, and the founder already knows it.
