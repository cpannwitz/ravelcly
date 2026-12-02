import { expect, it } from 'vitest';
import { MockLanguageModelV4 } from 'ai/test';
import { readListings } from '../pipeline.ts';
import { readLlm } from './llm.ts';

// Times the model gives belong to the Venue's time zone, not the machine's.
process.env.TZ = 'America/Los_Angeles';

/** An AI SDK mock model answering every call with `answer` as JSON, keeping the prompts it saw. */
function mockModel(answer: unknown) {
  return new MockLanguageModelV4({
    doGenerate: async () => ({
      content: [{ type: 'text', text: JSON.stringify(answer) }],
      finishReason: { unified: 'stop', raw: 'stop' },
      usage: {
        inputTokens: { total: 100, noCache: 100, cacheRead: 0, cacheWrite: 0 },
        outputTokens: { total: 20, text: 20, reasoning: 0 },
      },
      warnings: [],
    }),
  });
}

// Synthetic page: free-text programme with no structure a selector could rely on.
const page = `<html><head><script>var tracking = 1;</script></head><body>
<h1>Programm</h1>
<p>Sa 12.12. – 20 Uhr: <a href="/gigs/testers">The Testers</a> + Support Act. <a href="https://tickets.test/1">Tickets</a></p>
<p>So 13.12. Flohmarkt im Hof, ganztags</p>
</body></html>`;

const read = (answer: unknown) => {
  const model = mockModel(answer);
  const listings = readListings(readLlm(model), {
    body: page,
    url: 'https://venue.test/programm',
    fetchedAt: new Date('2026-12-01T06:00:00Z'),
    timeZone: 'Europe/Berlin',
  });
  return { model, listings };
};

it('shows the model the page text with absolute links, without scripts', async () => {
  const { model, listings } = read({ listings: [] });
  await listings;
  const prompt = JSON.stringify(model.doGenerateCalls[0]!.prompt);
  expect(prompt).toContain('The Testers');
  expect(prompt).toContain('https://venue.test/gigs/testers');
  expect(prompt).toContain('https://tickets.test/1');
  expect(prompt).not.toContain('tracking');
});

it('reads an unstructured Venue page into Listings, classified as music or not', async () => {
  const { listings } = read({
    listings: [
      {
        title: 'The Testers',
        date: '2026-12-12',
        startTime: '20:00',
        artists: ['The Testers', 'Support Act'],
        url: 'https://venue.test/gigs/testers',
        ticketUrl: 'https://tickets.test/1',
        isMusic: true,
      },
      { title: 'Flohmarkt im Hof', date: '2026-12-13', artists: [], isMusic: false },
    ],
  });

  expect(await listings).toEqual([
    {
      status: 'ok',
      facts: {
        sourceKey: 'https://venue.test/gigs/testers',
        title: 'The Testers',
        startAt: new Date('2026-12-12T19:00:00Z'), // 20:00 in Dresden
        artists: [
          { name: 'The Testers', links: [] },
          { name: 'Support Act', links: [] },
        ],
        sourceUrl: 'https://venue.test/gigs/testers',
        ticketOffers: [{ url: 'https://tickets.test/1' }],
        sourceTags: [],
        isMusic: true,
      },
    },
    {
      status: 'ok',
      facts: {
        sourceKey: 'Flohmarkt im Hof#2026-12-13', // no link of its own: title and day
        title: 'Flohmarkt im Hof',
        localDate: '2026-12-13',
        artists: [],
        ticketOffers: [],
        sourceTags: [],
        isMusic: false,
      },
    },
  ]);
});
