# Fetch → Listing → Concert, with raw Fetches kept privately

Every Source response is stored as a raw Fetch, extracted into Listings (one per Concert per Fetch), and Listings are merged into deduplicated Concerts. Each step can be re-run from the one before it, so parsers and models can improve without re-fetching, and evals get fixed inputs. Fetches and eval inputs contain copyrighted venue pages and newsletter emails, so they live only in the database or a gitignored `evals/fixtures/` (backed up privately); the public repo holds code, labels and docs.
