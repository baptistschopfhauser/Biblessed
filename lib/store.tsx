import AsyncStorage from '@react-native-async-storage/async-storage';
import type { User } from '@supabase/supabase-js';
import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';

import { TRANSLATIONS, TranslationId } from '@/lib/bible';
import { deviceLang, Lang, STRINGS } from '@/lib/i18n';
import type { PlanId, PlanState } from '@/lib/plans';
import { ensureSession, supabase } from '@/lib/supabase';

export type MarkKind = 'like' | 'bookmark';
type Progress = Record<string, { chapter: number; verse: number; updated_at: string }>;

type Store = {
  lang: Lang;
  t: (typeof STRINGS)['de'];
  setLang: (l: Lang) => void;
  translation: TranslationId;
  translationChoice: TranslationId | null; // null = follow the app language
  setTranslation: (t: TranslationId | null) => void;
  showArt: boolean; // experimental verse backgrounds, this device only
  setShowArt: (on: boolean) => void;
  user: User | null;
  marks: Set<string>; // "kind:ref"
  toggleMark: (kind: MarkKind, ref: string) => void;
  progress: Progress;
  saveProgress: (book: string, chapter: number, verse: number) => void;
  resumeRef?: string; // where reading resumes; undefined until progress is loaded
  continueFrom: (ref: string) => void; // make this the place where the Lesen tab resumes
  readChapters: Set<string>; // "BOOK.chapter", read to the last verse
  markRead: (book: string, chapter: number) => void;
  plans: Partial<Record<PlanId, PlanState>>;
  setPlan: (id: PlanId, state: PlanState | null) => void; // null = stop the plan
};

const Ctx = createContext<Store>(null!);
export const useStore = () => useContext(Ctx);

const local = {
  get: async <T,>(k: string, fallback: T): Promise<T> => JSON.parse((await AsyncStorage.getItem(k)) ?? 'null') ?? fallback,
  set: (k: string, v: unknown) => AsyncStorage.setItem(k, JSON.stringify(v)),
};

const START = 'GEN.1.1';
const lastRef = (p: Progress) => {
  const last = Object.entries(p).sort((a, b) => b[1].updated_at.localeCompare(a[1].updated_at))[0];
  return last ? `${last[0]}.${last[1].chapter}.${last[1].verse}` : START;
};

export function StoreProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(deviceLang());
  const [user, setUser] = useState<User | null>(null);
  const [marks, setMarks] = useState<Set<string>>(new Set());
  const [progress, setProgress] = useState<Progress>({});
  const [resumeRef, setResumeRef] = useState<string>();
  const [readChapters, setReadChapters] = useState<Set<string>>(new Set());
  const [plans, setPlans] = useState<Store['plans']>({});
  const [translationChoice, setTranslationChoice] = useState<TranslationId | null>(null);
  const translation = translationChoice ?? (lang === 'de' ? 'allioli' : 'webc');
  const [showArt, setShowArtState] = useState(false);

  // Load settings, session and the user's data. Without Supabase everything lives in AsyncStorage.
  useEffect(() => {
    local.get<Lang | null>('lang', null).then((l) => l && setLangState(l));
    local.get<TranslationId | null>('translation', null).then((t) => t && t in TRANSLATIONS && setTranslationChoice(t));
    local.get('showArt', false).then(setShowArtState);
    if (!supabase) {
      local.get<string[]>('marks', []).then((m) => setMarks(new Set(m)));
      local.get<Store['plans']>('plans', {}).then(setPlans);
      local.get<string[]>('readChapters', []).then((r) => setReadChapters(new Set(r)));
      local.get<Progress>('progress', {}).then((p) => {
        setProgress(p);
        setResumeRef(lastRef(p));
      });
      return;
    }
    ensureSession().then(setUser).catch((e) => {
      console.error(e);
      setResumeRef(START);
    });
    const { data } = supabase.auth.onAuthStateChange((_e, session) => setUser(session?.user ?? null));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!supabase || !user) return;
    supabase.from('verse_marks').select('kind, verse_ref').then(({ data, error }) => {
      if (error) return console.error(error);
      setMarks(new Set(data.map((m) => `${m.kind}:${m.verse_ref}`)));
    });
    supabase.from('reading_progress').select('book, chapter, verse, updated_at').then(({ data, error }) => {
      if (error) return console.error(error), setResumeRef(START);
      const p: Progress = Object.fromEntries(data.map(({ book, ...row }) => [book, row]));
      setProgress(p);
      setResumeRef(lastRef(p));
    });
    supabase.from('read_chapters').select('book, chapter').then(({ data, error }) => {
      if (error) return console.error(error);
      setReadChapters(new Set(data.map((r) => `${r.book}.${r.chapter}`)));
    });
    supabase.from('reading_plans').select('plan_id, started, done').then(({ data, error }) => {
      if (error) return console.error(error);
      setPlans(Object.fromEntries(data.map(({ plan_id, ...row }) => [plan_id, row])));
    });
  }, [user?.id]);

  const setLang = (l: Lang) => {
    setLangState(l);
    local.set('lang', l);
  };
  const setTranslation = (t: TranslationId | null) => {
    setTranslationChoice(t);
    local.set('translation', t);
  };
  const setShowArt = (on: boolean) => {
    setShowArtState(on);
    local.set('showArt', on);
  };

  const toggleMark = useCallback((kind: MarkKind, ref: string) => {
    const key = `${kind}:${ref}`;
    const on = !marks.has(key);
    const next = new Set(marks);
    on ? next.add(key) : next.delete(key);
    setMarks(next);
    if (!supabase) return void local.set('marks', [...next]);
    if (!user) return;
    const q = on
      ? supabase.from('verse_marks').upsert({ user_id: user.id, verse_ref: ref, kind })
      : supabase.from('verse_marks').delete().match({ user_id: user.id, verse_ref: ref, kind });
    q.then(({ error }) => error && console.error(error));
  }, [marks, user]);

  const saveProgress = useCallback((book: string, chapter: number, verse: number) => {
    const row = { chapter, verse, updated_at: new Date().toISOString() };
    setProgress((prev) => {
      const next = { ...prev, [book]: row };
      if (!supabase) local.set('progress', next);
      return next;
    });
    if (supabase && user)
      supabase.from('reading_progress').upsert({ user_id: user.id, book, ...row })
        .then(({ error }) => error && console.error(error));
  }, [user]);

  const continueFrom = (ref: string) => {
    const [book, chapter, verse] = ref.split('.');
    saveProgress(book, Number(chapter), Number(verse));
    setResumeRef(ref);
  };

  const markRead = useCallback((book: string, chapter: number) => {
    const key = `${book}.${chapter}`;
    if (readChapters.has(key)) return;
    const next = new Set(readChapters).add(key);
    setReadChapters(next);
    if (!supabase) return void local.set('readChapters', [...next]);
    if (user) supabase.from('read_chapters').upsert({ user_id: user.id, book, chapter })
      .then(({ error }) => error && console.error(error));
  }, [readChapters, user]);

  const setPlan = useCallback((id: PlanId, state: PlanState | null) => {
    setPlans((prev) => {
      const next = { ...prev };
      if (state) next[id] = state;
      else delete next[id];
      if (!supabase) local.set('plans', next);
      return next;
    });
    if (!supabase || !user) return;
    const q = state
      ? supabase.from('reading_plans').upsert({ user_id: user.id, plan_id: id, ...state })
      : supabase.from('reading_plans').delete().match({ user_id: user.id, plan_id: id });
    q.then(({ error }) => error && console.error(error));
  }, [user]);

  return (
    <Ctx.Provider
      value={{ lang, t: STRINGS[lang], setLang, translation, translationChoice, setTranslation, showArt, setShowArt, user, marks, toggleMark, progress, saveProgress, resumeRef, continueFrom, readChapters, markRead, plans, setPlan }}>
      {children}
    </Ctx.Provider>
  );
}
