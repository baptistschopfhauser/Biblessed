import { BOOKS } from '@/constants/books';
import { TRANSLATIONS, TranslationId } from '@/lib/bible';
import type { Lang } from '@/lib/i18n';

export type PlanId = 'bible365' | 'nt90' | 'gospels30' | 'psalms30';
export type PlanState = { started: string; done: number[] }; // started: YYYY-MM-DD, done: finished day indexes (0-based)

const NT = BOOKS.slice(BOOKS.findIndex((b) => b.code === 'MAT')).map((b) => b.code);
export const PLANS: Record<PlanId, { days: number; books: string[]; de: string; en: string }> = {
  bible365: { days: 365, books: BOOKS.map((b) => b.code), de: 'Die Bibel in einem Jahr', en: 'The Bible in a year' },
  nt90: { days: 90, books: NT, de: 'Neues Testament in 90 Tagen', en: 'New Testament in 90 days' },
  gospels30: { days: 30, books: ['MAT', 'MAR', 'LUK', 'JOH'], de: 'Die Evangelien in 30 Tagen', en: 'The Gospels in 30 days' },
  psalms30: { days: 30, books: ['PSA'], de: 'Die Psalmen in 30 Tagen', en: 'The Psalms in 30 days' },
};

type Chapter = { book: string; chapter: number };

// The chapters of each day: all chapters of the plan, split as evenly as possible.
export function planDays(id: PlanId, t: TranslationId): Chapter[][] {
  const { days, books } = PLANS[id];
  const all = books.flatMap((book) => Array.from({ length: TRANSLATIONS[t].chapters[book] }, (_, i) => ({ book, chapter: i + 1 })));
  return Array.from({ length: days }, (_, d) => all.slice(Math.floor((d * all.length) / days), Math.floor(((d + 1) * all.length) / days)));
}

// "Genesis 1–4", "Genesis 50 · Exodus 1–3"
export function dayLabel(chapters: Chapter[], lang: Lang) {
  const groups: Chapter[][] = [];
  for (const c of chapters) {
    const last = groups[groups.length - 1];
    last && last[0].book === c.book ? last.push(c) : groups.push([c]);
  }
  return groups.map((g) => {
    const name = BOOKS.find((b) => b.code === g[0].book)![lang];
    const [a, b] = [g[0].chapter, g[g.length - 1].chapter];
    return a === b ? `${name} ${a}` : `${name} ${a}–${b}`;
  }).join(' · ');
}

// The day to read next: the first day not yet done.
export const nextDay = (s: PlanState, days: number) => {
  for (let d = 0; d < days; d++) if (!s.done.includes(d)) return d;
  return undefined;
};

export const newPlan = (): PlanState => {
  const d = new Date(); // local date, not UTC
  return { started: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, done: [] };
};
