import { useNavigation } from 'expo-router';
import { useEffect, useState } from 'react';

import VerseFeed from '@/components/VerseFeed';
import { getChapter, nextChapter, parseRef, refLabel, Verse } from '@/lib/bible';
import { useStore } from '@/lib/store';

// Verse-by-verse feed from `start` on, appending the following chapters. Counts a chapter as read at its last verse.
export default function ChapterFeed({ start, onVisible }: { start: string; onVisible?: (v: Verse) => void }) {
  const { translation, lang, markRead } = useStore();
  const navigation = useNavigation();
  const [verses, setVerses] = useState<Verse[]>([]);
  const [current, setCurrent] = useState<Verse>();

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
        // shortcut: the chapter's last verse in this feed; if the next chapter is not loaded yet that is still the chapter end.
        const next = verses[verses.indexOf(v) + 1];
        if (!next || next.chapter !== v.chapter) markRead(v.book, v.chapter);
      }}
    />
  );
}
