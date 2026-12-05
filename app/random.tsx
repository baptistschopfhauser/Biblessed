import { useEffect, useState } from 'react';

import VerseFeed from '@/components/VerseFeed';
import { getVerse, randomVerse, Verse, verseOfTheDayRef } from '@/lib/bible';
import { useStore } from '@/lib/store';

// Endless random verses, starting with the verse of the day (opened from the Heute tab).
export default function RandomScreen() {
  const { translation, t } = useStore();
  const [verses, setVerses] = useState<Verse[]>([]);

  const more = (n: number) =>
    Promise.all(Array.from({ length: n }, () => randomVerse(translation))).then((vs) => setVerses((prev) => [...prev, ...vs]));

  useEffect(() => {
    getVerse(translation, verseOfTheDayRef()).then((v) => {
      setVerses(v ? [v] : []);
      more(10);
    });
  }, [translation]);

  if (!verses.length) return null;
  return <VerseFeed verses={verses} onEndReached={() => more(10)} badge={(i) => (i === 0 ? t.verseOfTheDay : undefined)} />;
}
