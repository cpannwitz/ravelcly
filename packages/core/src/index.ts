import { z } from 'zod';

/** What a Listing must carry before it is stored with Extraction Status "ok". */
export const ListingFacts = z.object({
  sourceKey: z.string().min(1),
  title: z.string().trim().min(1),
  startAt: z.date(),
  endAt: z.date().optional(),
  sourceUrl: z.url().optional(),
  description: z.string().optional(),
});
export type ListingFacts = z.infer<typeof ListingFacts>;

/** The calendar date of an instant in a time zone, as YYYY-MM-DD. */
export function localDate(instant: Date, timeZone: string): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone }).format(instant);
}
