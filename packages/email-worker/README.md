# Email Worker

Stores every newsletter sent to `newsletters+<venue>@stagepoi.com` unparsed in the EU R2 bucket `stagepoi-newsletters`. Each object is named `<arrival time>-<uuid>.eml`. Its custom metadata holds `recipient` (with the `+tag`), `sender` (the envelope sender), `from` (the From header), `message-id` and `arrived-at`. Each value is cut to 300 characters. The pipeline imports and deletes the objects (#19).

## Before the first deploy

Add the bucket's 90-day expiry, so no email stays longer even while the pipeline doesn't import yet (`docs/legal/cloudflare.md`). In the dashboard, go to **R2 → stagepoi-newsletters → Settings → Object lifecycle rules → Add rule**. Apply it to all objects and delete them 90 days after upload.

## Deploy

```sh
pnpm --filter @stagepoi/email-worker exec wrangler login   # once
pnpm --filter @stagepoi/email-worker deploy
```

## Route the newsletter address to it

Once, in the Cloudflare dashboard: **stagepoi.com → Email → Email Routing → Routing rules → Create address**.

- Custom address: `newsletters`
- Action: **Send to a Worker**
- Destination: `stagepoi-email`

Subaddressing is on (Email Routing → Settings), so `newsletters+<venue>@` matches this rule and keeps its `+tag` (`docs/legal/cloudflare.md`).
