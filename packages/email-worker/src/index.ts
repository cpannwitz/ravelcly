// The parts of the Workers runtime this Worker uses. @cloudflare/workers-types would redefine Node's globals
// for the whole workspace typecheck, so they're declared here instead.
interface EmailMessage {
  from: string; // envelope sender
  to: string; // envelope recipient, with its +tag (docs/legal/cloudflare.md, Subaddressing)
  headers: Headers;
  raw: ReadableStream<Uint8Array>;
  rawSize: number;
}
interface Bucket {
  put(key: string, value: ReadableStream, options: { httpMetadata: { contentType: string }; customMetadata: Record<string, string> }): Promise<unknown>;
}
declare const FixedLengthStream: new (length: number) => TransformStream<Uint8Array, Uint8Array>;

export interface Env {
  NEWSLETTERS: Bucket; // the EU bucket stagepoi-newsletters (wrangler.jsonc)
}

/**
 * Stores every email routed to it in R2 as it arrived, for the pipeline to import as a Fetch (#19).
 * It never parses the email: the free plan allows 10 ms CPU per invocation (docs/legal/cloudflare.md).
 * A failed write throws rather than being swallowed, so a lost email shows up as an error in the Worker's logs.
 */
export default {
  async email(message: EmailMessage, env: Env): Promise<void> {
    const arrivedAt = new Date().toISOString();
    // Lower-case keys, as the S3 API returns them (x-amz-meta-*). `from` is the newsletter's own address: the envelope
    // sender is often a bounce address that changes per email. Values are cut so all fit R2's 2 KB metadata limit.
    const metadata = {
      recipient: message.to,
      sender: message.from,
      from: message.headers.get('from'),
      'message-id': message.headers.get('message-id'),
      'arrived-at': arrivedAt,
    };
    // R2 only takes a stream of known length.
    await env.NEWSLETTERS.put(`${arrivedAt}-${crypto.randomUUID()}.eml`, message.raw.pipeThrough(new FixedLengthStream(message.rawSize)), {
      httpMetadata: { contentType: 'message/rfc822' },
      customMetadata: Object.fromEntries(Object.entries(metadata).flatMap(([k, v]) => (v ? [[k, v.slice(0, 300)]] : []))),
    });
  },
};
