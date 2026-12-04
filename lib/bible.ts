import * as allioli from '@/assets/bibles/allioli';
import * as webc from '@/assets/bibles/webc';
import { BOOKS, bookByCode } from '@/constants/books';

// Add a translation: run scripts/import-bible.mjs, then register it here.
export const TRANSLATIONS = {
  allioli: {
    name: 'Allioli-Arndt 1914',
    lang: 'de',
    source: 'Gemeinfrei. Digitalisierung: Michael Ullinger und FJM (vulgata.info), via Zefania XML.',
    ...allioli,
  },
  webc: {
    name: 'World English Bible (Catholic)',
    lang: 'en',
    source: 'Public domain, via eBible.org.',
    ...webc,
  },
};
export type TranslationId = keyof typeof TRANSLATIONS;

export type Verse = { ref: string; book: string; chapter: number; verse: number; text: string };

const cache = new Map<string, string[][]>();
export async function loadBook(t: TranslationId, code: string) {
  const key = `${t}/${code}`;
  if (!cache.has(key)) cache.set(key, (await TRANSLATIONS[t].loaders[code]()).default);
  return cache.get(key)!;
}

export const makeRef = (book: string, chapter: number, verse: number) => `${book}.${chapter}.${verse}`;
export function parseRef(ref: string) {
  const [book, c, v] = ref.split('.');
  return { book, chapter: Number(c), verse: Number(v) };
}
export function refLabel(ref: string, lang: 'de' | 'en') {
  const { book, chapter, verse } = parseRef(ref);
  const name = bookByCode(book)?.[lang] ?? book;
  return lang === 'de' ? `${name} ${chapter},${verse}` : `${name} ${chapter}:${verse}`;
}

export async function getChapter(t: TranslationId, book: string, chapter: number): Promise<Verse[]> {
  const verses = (await loadBook(t, book))[chapter - 1] ?? [];
  return verses
    .map((text, i) => ({ ref: makeRef(book, chapter, i + 1), book, chapter, verse: i + 1, text }))
    .filter((v) => v.text); // verses this translation leaves out are stored as ""

}

export async function getVerse(t: TranslationId, ref: string): Promise<Verse | undefined> {
  const { book, chapter, verse } = parseRef(ref);
  const text = (await loadBook(t, book))[chapter - 1]?.[verse - 1];
  return text ? { ref, book, chapter, verse, text } : undefined;
}

// Next chapter in canonical order, or undefined at the end of Revelation.
export function nextChapter(t: TranslationId, book: string, chapter: number) {
  const i = BOOKS.findIndex((b) => b.code === book);
  if (chapter < TRANSLATIONS[t].chapters[book]) return { book, chapter: chapter + 1 };
  const next = BOOKS[i + 1];
  return next && { book: next.code, chapter: 1 };
}

export async function randomVerse(t: TranslationId): Promise<Verse> {
  const b = BOOKS[Math.floor(Math.random() * BOOKS.length)];
  const chapter = 1 + Math.floor(Math.random() * TRANSLATIONS[t].chapters[b.code]);
  const verses = await getChapter(t, b.code, chapter);
  return verses[Math.floor(Math.random() * verses.length)];
}

export async function search(t: TranslationId, query: string, limit = 100): Promise<Verse[]> {
  const q = query.trim().toLowerCase();
  if (q.length < 3) return [];
  const results: Verse[] = [];
  for (const b of BOOKS) {
    const chapters = await loadBook(t, b.code);
    for (let c = 0; c < chapters.length; c++)
      for (let v = 0; v < chapters[c].length; v++)
        if (chapters[c][v].toLowerCase().includes(q)) {
          results.push({ ref: makeRef(b.code, c + 1, v + 1), book: b.code, chapter: c + 1, verse: v + 1, text: chapters[c][v] });
          if (results.length >= limit) return results;
        }
  }
  return results;
}

// Curated list; Psalms use Hebrew numbering (WEB, Einheitsübersetzung), e.g. Ps 23 = "The Lord is my shepherd".
const DAILY = [
  'JOH.3.16', 'PSA.23.1', 'ROM.8.28', 'MAT.11.28', 'ISA.41.10', 'PHI.4.13', 'JER.29.11', 'MAT.6.33',
  'PRO.3.5', 'JOH.14.6', '1CO.13.4', 'JOS.1.9', 'PSA.119.105', 'MAT.5.9', 'LUK.1.38', 'JOH.8.12',
  'SIR.2.1', 'WIS.3.1', 'GAL.2.20', 'EPH.2.8', 'HEB.11.1', '1JO.4.8', 'REV.21.4', 'MAT.28.20',
  'PSA.27.1', 'LAM.3.22', 'JOH.15.5', 'MIC.6.8', 'TOB.12.8', 'LUK.6.36', 'MAT.16.18',
];
export function verseOfTheDayRef(date = new Date()) {
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
  return DAILY[day % DAILY.length];
}
