import { expect, it } from 'vitest';
import { MockLanguageModelV4 } from 'ai/test';
import { readListings } from '../pipeline.ts';
import { readNewsletter } from './newsletter.ts';

const model = () =>
  new MockLanguageModelV4({
    doGenerate: async () => ({
      content: [{ type: 'text', text: JSON.stringify({ listings: [] }) }],
      finishReason: { unified: 'stop', raw: 'stop' },
      usage: { inputTokens: { total: 100, noCache: 100, cacheRead: 0, cacheWrite: 0 }, outputTokens: { total: 20, text: 20, reasoning: 0 } },
      warnings: [],
    }),
  });

it('shows the model a plain-text email as text, decoded', async () => {
  const m = model();
  const body = [
    'From: Scheune <news@scheune.test>',
    'Subject: =?utf-8?Q?Programm_f=C3=BCr_Dezember?=',
    'Content-Type: text/plain; charset=utf-8',
    'Content-Transfer-Encoding: quoted-printable',
    '',
    'Sa 12.12. The Testers <3 Gr=C3=BC=C3=9Fe',
    'https://scheune.test/gigs/1',
  ].join('\r\n');

  await readListings(readNewsletter(m), { body, fetchedAt: new Date('2026-12-01T06:00:00Z'), timeZone: 'Europe/Berlin' });

  const prompt = JSON.stringify(m.doGenerateCalls[0]!.prompt);
  expect(prompt).toContain('Sa 12.12. The Testers <3 Grüße\\nhttps://scheune.test/gigs/1');
  expect(prompt).toContain('Programm für Dezember'); // the subject often names the month
  expect(prompt).not.toContain('quoted-printable');
});
