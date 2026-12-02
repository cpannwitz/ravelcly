import { generateText, Output, wrapLanguageModel, type LanguageModel } from 'ai';
import { createOpenRouter } from '@openrouter/ai-sdk-provider';
import { z } from 'zod';

/** A model object, never a bare ID string: a string would route through the AI SDK's default gateway, outside the LLM gate. */
export type Model = Exclude<LanguageModel, string>;

// Pinned: switching models changes extraction quality, so it's a reviewed change here (compare on the eval set, #14).
// It needs a ZDR endpoint on OpenRouter (docs/legal/openrouter.md lists the tested ones).
export const MODEL_ID = 'openai/gpt-oss-20b';

/**
 * The pipeline's model through OpenRouter, or undefined without an API key. ZDR is enforced twice
 * (docs/legal/openrouter.md): account-wide "ZDR only", and `zdr: true` here, which fails a call rather than
 * route it to an endpoint that keeps data.
 */
export function openRouterModel(): Model | undefined {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) return undefined;
  return createOpenRouter({ apiKey }).chat(MODEL_ID, { provider: { zdr: true }, usage: { include: true } });
}

/** The model, adding up what each call cost as OpenRouter reports it. */
export function withCost(model: Model): { model: Model; costUsd: () => number } {
  let total = 0;
  const counted = wrapLanguageModel({
    model,
    middleware: {
      wrapGenerate: async ({ doGenerate }) => {
        const result = await doGenerate();
        const cost = (result.providerMetadata?.openrouter?.usage as { cost?: unknown } | undefined)?.cost;
        if (typeof cost === 'number') total += cost;
        return result;
      },
    },
  });
  return { model: counted, costUsd: () => total };
}

/** What the classifier sees of a Listing. */
export interface ListingToClassify {
  title: string;
  artists: string[];
  tags: string[];
  description?: string;
}

// shortcut: the description is cut to this many characters; raise it if the eval set shows misses on short titles.
const MAX_DESCRIPTION_CHARS = 500;

// The founder's line between Concerts and town events, for the classifier and the LLM extractor alike.
// Leans to "music" when unsure: a wrong yes is one Concert too many, a wrong no hides a gig for good.
export const MUSIC_RULE =
  'An event is music when live music or a DJ set is the main reason to go: concerts, gigs, club nights, DJ parties, ' +
  'open mics, jam sessions, karaoke nights and festivals all count. It is not music when music is only a side part ' +
  'of something else, such as a reading, film screening, theatre or dance show, market, tour, talk, workshop or party ' +
  'with background music. When the listing does not make it clear, answer that it is music.';

// Each verdict names its event's `n`: a bare list of booleans let the live model shift answers onto the wrong events.
const Verdicts = z.object({ verdicts: z.array(z.object({ n: z.number().int(), isMusic: z.boolean() })).describe('one per event, with its n') });

/** Classifies Listings as music or town events in one call. Throws when the model's answer leaves one out. */
export async function classifyMusic(model: Model, listings: ListingToClassify[]): Promise<boolean[]> {
  const { output } = await generateText({
    model,
    output: Output.object({ schema: Verdicts }),
    system: `You classify events listed by a venue, judging each on its own. ${MUSIC_RULE}`,
    prompt: JSON.stringify(listings.map((l, n) => ({ n, ...l, description: l.description?.slice(0, MAX_DESCRIPTION_CHARS) }))),
  });
  const byN = new Map(output.verdicts.map((v) => [v.n, v.isMusic]));
  return listings.map((_, n) => {
    const verdict = byN.get(n);
    if (verdict === undefined) throw new Error(`no verdict for event ${n}`);
    return verdict;
  });
}
