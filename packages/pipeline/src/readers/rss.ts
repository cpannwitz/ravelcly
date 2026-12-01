import { parseFeed } from 'feedsmith';
import type { Reader } from '../pipeline.ts';

const instant = (v: string | undefined) => {
  const d = v ? new Date(v) : undefined;
  return d && !Number.isNaN(d.getTime()) ? d : undefined;
};
const tags = (values: (string | undefined)[] = []) =>
  values.flatMap((value) => (value ? [{ value, field: 'category', kind: 'category' }] : []));
const isImage = (type?: string) => type?.startsWith('image/');

// Feeds have no fields for Artists, doors, end or Ticket Offers, so this reader leaves them empty.
// shortcut: the event start is taken from pubDate (RSS) or published (Atom), as venue event feeds like The Events
// Calendar's do; a feed that dates its items by posting needs the LLM extractor (#12) instead.
export const readRss: Reader = ({ body }) => {
  const { format, feed } = parseFeed(body);
  if (format === 'atom') {
    return (feed.entries ?? []).map((e) => {
      const link = (rel: string) => e.links?.find((l) => (l.rel ?? 'alternate') === rel && (rel !== 'enclosure' || isImage(l.type)))?.href;
      return {
        sourceKey: e.id,
        title: e.title?.value,
        startAt: instant(e.published),
        sourceUrl: link('alternate'),
        posterUrl: link('enclosure'),
        description: e.summary?.value ?? e.content?.value,
        sourceTags: tags(e.categories?.map((c) => c.term)),
      };
    });
  }
  // shortcut: no Venue publishes a JSON Feed yet (docs/research/dresden-concert-sources.md); map its items when one does.
  if (format === 'json') throw new Error('JSON Feed is not supported yet');
  return (feed.items ?? []).map((i) => ({
    sourceKey: ('guid' in i ? i.guid?.value : undefined) ?? i.link,
    title: i.title,
    startAt: instant('pubDate' in i ? i.pubDate : undefined),
    sourceUrl: i.link,
    posterUrl:
      ('enclosures' in i ? i.enclosures?.find((x) => isImage(x.type))?.url : undefined) ??
      i.media?.contents?.find((x) => x.medium === 'image' || isImage(x.type))?.url,
    description: i.description ?? i.content?.encoded,
    sourceTags: tags('categories' in i ? i.categories?.map((c) => c.name) : []),
  }));
};
