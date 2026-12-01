import { afterEach, expect, it, vi } from 'vitest';
import worker from './index.ts';

// Workers-only global: R2 needs a stream of known length. Node has none, so a pass-through stands in.
(globalThis as any).FixedLengthStream ??= class extends TransformStream {
  constructor(_length: number) {
    super();
  }
};
afterEach(() => vi.useRealTimers());

/** A fake R2 binding that keeps each object's body as text with its options. */
function fakeBucket() {
  const objects = new Map<string, unknown>();
  return {
    objects,
    async put(key: string, value: ReadableStream, options: unknown) {
      objects.set(key, { body: await new Response(value).text(), options });
      return {};
    },
  };
}

const raw = [
  'From: Scheune <news@scheune.test>',
  'To: newsletters+scheune@stagepoi.com',
  'Message-ID: <42@scheune.test>',
  'Subject: Programm Dezember',
  'Content-Type: text/plain; charset=utf-8',
  '',
  'Sa 12.12. The Testers – Grüße!',
].join('\r\n');
const email = (headers: Record<string, string>) => {
  const bytes = new TextEncoder().encode(raw);
  return {
    from: 'bounce@mailer.test', // the envelope sender, not the From header
    to: 'newsletters+scheune@stagepoi.com',
    headers: new Headers(headers),
    raw: new Response(bytes).body!,
    rawSize: bytes.length,
  };
};

it('stores each raw email in R2, unparsed, with its envelope and arrival time', async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-01T06:00:00Z'));
  const bucket = fakeBucket();

  await worker.email(email({ 'message-id': '<42@scheune.test>' }), { NEWSLETTERS: bucket });

  expect([...bucket.objects]).toEqual([
    [
      expect.stringMatching(/^2026-12-01T06:00:00\.000Z-[0-9a-f-]{36}\.eml$/),
      {
        body: raw,
        options: {
          httpMetadata: { contentType: 'message/rfc822' },
          customMetadata: {
            recipient: 'newsletters+scheune@stagepoi.com',
            sender: 'bounce@mailer.test',
            messageId: '<42@scheune.test>',
            arrivedAt: '2026-12-01T06:00:00.000Z',
          },
        },
      },
    ],
  ]);
});

it('stores an email without a Message-ID too', async () => {
  const bucket = fakeBucket();
  await worker.email(email({}), { NEWSLETTERS: bucket });
  const [stored] = bucket.objects.values() as Iterable<{ options: { customMetadata: object } }>;
  expect(stored!.options.customMetadata).not.toHaveProperty('messageId');
});
