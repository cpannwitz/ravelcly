import { AwsClient } from 'aws4fetch';
import type { Db } from '@stagepoi/db';
import type { FetchOutcome } from './pipeline.ts';

/** The R2 bucket the Email Worker stores raw emails in, with each object's custom metadata (packages/email-worker). */
export interface NewsletterBucket {
  list(): Promise<{ key: string; metadata: Record<string, string> }[]>;
  get(key: string): Promise<string>;
  delete(key: string): Promise<void>;
}

const BUCKET = 'stagepoi-newsletters';

/**
 * The newsletter bucket through R2's S3-compatible API, or undefined without its credentials. The bucket is in the EU
 * jurisdiction, so it has its own endpoint (docs/legal/cloudflare.md).
 * shortcut: lists one page of 1000 objects per run; imported ones are deleted, so the rest come next run.
 */
export function r2Bucket(): NewsletterBucket | undefined {
  const { R2_ACCOUNT_ID: account, R2_ACCESS_KEY_ID: accessKeyId, R2_SECRET_ACCESS_KEY: secretAccessKey } = process.env;
  if (!account || !accessKeyId || !secretAccessKey) return undefined;
  const client = new AwsClient({ accessKeyId, secretAccessKey, service: 's3', region: 'auto' });
  const base = `https://${account}.eu.r2.cloudflarestorage.com/${BUCKET}`;
  const call = async (path: string, method = 'GET') => {
    const res = await client.fetch(`${base}${path}`, { method });
    if (!res.ok) throw new Error(`R2 ${method} ${path}: HTTP ${res.status}`);
    return res;
  };
  const object = (key: string) => `/${encodeURIComponent(key)}`;
  return {
    async list() {
      const xml = await (await call('?list-type=2')).text();
      // Object keys are the Worker's own `<ISO time>-<uuid>.eml`, so no XML entities to decode.
      const keys = [...xml.matchAll(/<Key>([^<]+)<\/Key>/g)].map((m) => m[1]!);
      return Promise.all(
        keys.map(async (key) => {
          const { headers } = await call(object(key), 'HEAD');
          const metadata = Object.fromEntries([...headers].flatMap(([k, v]) => (k.startsWith('x-amz-meta-') ? [[k.slice(11), v]] : [])));
          return { key, metadata };
        }),
      );
    },
    get: async (key) => (await call(object(key))).text(),
    delete: async (key) => void (await call(object(key), 'DELETE')),
  };
}

// "Scheune <News@Scheune.test>" → "news@scheune.test"
const address = (header = '') => (header.match(/<([^>]+)>/)?.[1] ?? header).trim().toLowerCase();

/**
 * Imports each email in the bucket as a Fetch of the newsletter Source whose address it was sent to, then deletes it
 * from R2. Only senders whose footer the founder checked for a TDM reservation (the Source's `senders`, #61) are
 * imported (docs/legal/tdm-text-and-data-mining.md); others, and emails to an address no Source has, stay in R2 and
 * are flagged every run until fixed or the bucket's 90-day lifecycle rule deletes them.
 */
export async function importNewsletters({ db, bucket }: { db: Db; bucket: NewsletterBucket }): Promise<FetchOutcome[]> {
  const sources = await db.selectFrom('source').select(['id', 'slug', 'url', 'config', 'retired']).where('format', '=', 'newsletter').execute();
  const outcomes: FetchOutcome[] = [];
  for (const { key, metadata } of await bucket.list()) {
    const recipient = (metadata.recipient ?? '').toLowerCase();
    const source = sources.find((s) => s.url.toLowerCase() === `mailto:${recipient}`);
    try {
      outcomes.push(
        source
          ? { source: source.slug, ...(await importEmail(db, bucket, source, key, metadata)) }
          : { source: recipient || key, outcome: 'failed', error: `no newsletter Source for ${recipient || 'a missing recipient'} (${key})` },
      );
    } catch (e) {
      // One bad object mustn't hold up the others.
      outcomes.push({ source: source?.slug ?? key, outcome: 'failed', error: `${key}: ${e instanceof Error ? e.message : String(e)}` });
    }
  }
  return outcomes;
}

async function importEmail(
  db: Db,
  bucket: NewsletterBucket,
  source: { id: string; config: unknown; retired: boolean },
  key: string,
  metadata: Record<string, string>,
): Promise<Omit<FetchOutcome, 'source'>> {
  // After an opt-out we may not keep this Source's emails.
  if (source.retired) {
    await bucket.delete(key);
    return { outcome: 'blocked', error: 'Source retired' };
  }
  const sender = address(metadata.from);
  const checked = ((source.config as { senders?: string[] } | null)?.senders ?? []).map((s) => address(s));
  if (!checked.includes(sender)) {
    return {
      outcome: 'failed',
      error: `sender ${sender || '(no From)'} not checked yet: check its footer for a TDM reservation, then add it to the Source's senders (${key})`,
    };
  }

  // Each email is its own page, so retention keeps it only while it lists an upcoming Concert (deleteExpiredFetches).
  const url = `mid:${metadata['message-id']?.replace(/^<|>$/g, '') || key}`;
  // Skipped if imported before: a run that stopped between storing and deleting it.
  const imported = await db.selectFrom('fetch').select('id').where('source_id', '=', source.id).where('url', '=', url).executeTakeFirst();
  if (!imported) {
    await db
      .insertInto('fetch')
      .values({
        source_id: source.id,
        url,
        fetched_at: new Date(metadata['arrived-at'] ?? Date.now()),
        // Not the envelope sender: a bounce address, often coding the subscriber, which no one needs.
        headers: { recipient: metadata.recipient, from: metadata.from, 'message-id': metadata['message-id'], 'arrived-at': metadata['arrived-at'] },
        content_type: 'message/rfc822',
        body: await bucket.get(key),
      })
      .execute();
  }
  await bucket.delete(key);
  return { outcome: 'stored' };
}
