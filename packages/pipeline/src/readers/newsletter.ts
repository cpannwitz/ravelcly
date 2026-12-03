import PostalMime from 'postal-mime';
import type { Model } from '../llm.ts';
import type { Reader } from '../pipeline.ts';
import { readLlm } from './llm.ts';

const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/**
 * A Venue newsletter (a raw email, as the Email Worker stored it) → candidate Listings, through the LLM extractor:
 * its subject and HTML part, or its text part when it has no HTML.
 * shortcut: the email was stored as UTF-8 text, so an 8-bit part in another charset arrives garbled; store the raw bytes if one does.
 */
export const readNewsletter =
  (model: Model): Reader =>
  async (input) => {
    const email = await PostalMime.parse(input.body);
    const content = email.html ?? `<pre>${escape(email.text ?? '')}</pre>`;
    // The Fetch's `mid:` URL is no base for links; newsletters link absolutely.
    return readLlm(model)({ ...input, url: undefined, body: `<h1>${escape(email.subject ?? '')}</h1>${content}` });
  };
