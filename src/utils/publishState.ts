import type { Article } from '../types.ts';

type Publishable = Pick<Article, 'draft' | 'scheduledAt'>;

type DatedArticle = Pick<Article, 'scheduledAt' | 'publishDate'>;

// Waktu terbit efektif sebuah artikel: scheduledAt (saat artikel terjadwal
// benar-benar terbit) bila valid, kalau tidak publishDate.
export function publishedTime(a: DatedArticle): number {
  const s = a.scheduledAt ? Date.parse(a.scheduledAt) : NaN;
  if (!isNaN(s)) return s;
  const p = a.publishDate ? Date.parse(a.publishDate) : NaN;
  return isNaN(p) ? 0 : p;
}

// Urutkan artikel dari yang TERBARU diterbitkan ke yang terlama.
// Dipakai feed depan supaya pengunjung selalu melihat artikel terbaru dulu.
// Sort stabil: bila waktunya sama, urutan asal dipertahankan.
export function sortByPublishDateDesc<T extends DatedArticle>(articles: T[]): T[] {
  return [...articles].sort((a, b) => publishedTime(b) - publishedTime(a));
}

// Artikel tampil untuk publik bila bukan draf dan waktu terbitnya sudah lewat.
export function isLive(a: Publishable, now: number = Date.now()): boolean {
  if (a.draft) return false;
  if (!a.scheduledAt) return true;
  const t = Date.parse(a.scheduledAt);
  return isNaN(t) ? true : t <= now;
}

export type PublishStatus = 'live' | 'scheduled' | 'draft';

export function publishStatus(a: Publishable, now: number = Date.now()): PublishStatus {
  if (a.draft) return 'draft';
  return isLive(a, now) ? 'live' : 'scheduled';
}
