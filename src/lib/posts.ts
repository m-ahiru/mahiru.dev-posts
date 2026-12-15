import { getCollection, type CollectionEntry } from 'astro:content';

export type Post = CollectionEntry<'posts'>;

/** Alle veröffentlichten Posts, neueste zuerst. */
export async function getPosts(): Promise<Post[]> {
  return (await getCollection('posts'))
    .filter((e) => !e.data.draft)
    .sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

export const fmtDate = (d: Date) =>
  d.toLocaleDateString('de-DE', { year: 'numeric', month: '2-digit', day: '2-digit' });

/** Lesezeit in Minuten (~200 Wörter/min, Markdown-Syntax grob rausgefiltert). */
export function readingTime(body: string | undefined): number {
  if (!body) return 1;
  const text = body
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[#>*_`~-]/g, ' ');
  const words = text.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

/** "1:23", "1:23.5", "0:01:23" oder 83 -> Sekunden. Ungültig -> 0. */
export function toSeconds(v: number | string | undefined): number {
  if (v === undefined) return 0;
  if (typeof v === 'number') return Math.max(0, v);
  const parts = v.trim().split(':').map(Number);
  if (parts.some((n) => Number.isNaN(n))) return 0;
  return Math.max(0, parts.reduce((acc, n) => acc * 60 + n, 0));
}
