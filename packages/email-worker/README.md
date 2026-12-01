# Email Worker

Stores every newsletter sent to `newsletters+<venue>@stagepoi.com` unparsed in the EU R2 bucket `stagepoi-newsletters`. Each object is named `<arrival time>-<uuid>.eml` and carries `recipient`, `sender`, `messageId` and `arrivedAt` as custom metadata. The pipeline imports and deletes the objects (#19).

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
