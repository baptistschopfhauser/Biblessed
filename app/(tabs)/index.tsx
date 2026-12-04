import { useLocalSearchParams, useNavigation } from 'expo-router';
import { useEffect, useState } from 'react';

import VerseFeed from '@/components/VerseFeed';
import { getChapter, nextChapter, parseRef, refLabel, Verse } from '@/lib/bible';
import { useStore } from '@/lib/store';

// Reading feed: starts at ?ref=, else the last read verse, else Genesis 1:1, and keeps appending chapters.
export default function ReadScreen() {
  const { ref } = useLocalSearchParams<{ ref?: string }>();
  const { translation, resumeRef, saveProgress, lang } = useStore();
  const navigation = useNavigation();
  const [verses, setVerses] = useState<Verse[]>([]);
  const [current, setCurrent] = useState<Verse>();

  const start = ref ?? resumeRef;

  useEffect(() => {
    if (!start) return;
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

  if (!start || !verses.length) return null;
  return (
    <VerseFeed
      key={start}
      verses={verses}
      initialIndex={Math.max(0, verses.findIndex((v) => v.verse >= parseRef(start).verse))}
      onEndReached={loadMore}
      onVisible={(v) => {
        setCurrent(v);
        saveProgress(v.book, v.chapter, v.verse);
      }}
    />
  );
}
