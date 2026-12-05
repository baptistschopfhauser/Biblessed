import { useNavigation } from 'expo-router';
import { useEffect, useRef, useState } from 'react';

import VerseFeed from '@/components/VerseFeed';
import { getChapter, nextChapter, parseRef, refLabel, Verse } from '@/lib/bible';
import { useStore } from '@/lib/store';

// Least time in a chapter before it counts as read, so swiping straight through does not count.
export const minReadMs = (verseCount: number) => Math.max(15, 2 * verseCount) * 1000;

// Verse-by-verse feed from `start` on, appending the following chapters. Counts a chapter as read at its last verse.
export default function ChapterFeed({ start, onVisible }: { start: string; onVisible?: (v: Verse) => void }) {
  const { translation, lang, markRead } = useStore();
  const navigation = useNavigation();
  const [verses, setVerses] = useState<Verse[]>([]);
  const [current, setCurrent] = useState<Verse>();
  const entered = useRef<Record<string, number>>({}); // "BOOK.chapter" → when you first saw it

  useEffect(() => {
    const { book, chapter } = parseRef(start);
    getChapter(translation, book, chapter).then(setVerses);
  }, [start, translation]);

  useEffect(() => {
    if (current) navigation.setOptions({ headerTitle: refLabel(current.ref, lang).replace(/[,:]\d+$/, '') });
  }, [current?.book, current?.chapter, lang]);

  const loadMore = () => {
    const last = verses[verses.length - 1];
    const next = last && nextChapter(translation, last.book, last.chapter);
    if (next) getChapter(translation, next.book, next.chapter).then((more) => setVerses((v) => [...v, ...more]));
  };

  const tryMarkRead = (v: Verse) => {
    const count = verses.filter((x) => x.book === v.book && x.chapter === v.chapter).length;
    if (Date.now() - (entered.current[`${v.book}.${v.chapter}`] ?? Date.now()) >= minReadMs(count)) markRead(v.book, v.chapter);
  };

  if (!verses.length) return null;
  return (
    <VerseFeed
      key={start}
      verses={verses}
      initialIndex={Math.max(0, verses.findIndex((v) => v.verse >= parseRef(start).verse))}
      onEndReached={loadMore}
      onVisible={(v) => {
        setCurrent(v);
        onVisible?.(v);
        entered.current[`${v.book}.${v.chapter}`] ??= Date.now();
        // Check on reaching a chapter's last verse, and again on swiping on into the next chapter.
        const i = verses.indexOf(v), next = verses[i + 1], prev = verses[i - 1];
        if (!next || next.chapter !== v.chapter) tryMarkRead(v);
        if (prev && prev.chapter !== v.chapter) tryMarkRead(prev);
      }}
    />
  );
}
