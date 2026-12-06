import { useEffect, useState } from 'react';
import { Image, StyleSheet } from 'react-native';

import { loaders } from '@/assets/art';
import { verseArt } from '@/lib/verseArt';

// One spec per verse ("scene|time|motif,motif"), per book in assets/art/<BOOK>.json, shared by all translations.
const books = new Map<string, Promise<string[][]>>();
const specs = (book: string) => {
  if (!books.has(book)) books.set(book, loaders[book] ? loaders[book]().then((m) => m.default, () => []) : Promise.resolve([]));
  return books.get(book)!;
};

// Experimental drawn background behind a verse.
export default function VerseArt({ verseRef }: { verseRef: string }) {
  const [uri, setUri] = useState<string>();
  useEffect(() => {
    const [book, chapter, verse] = verseRef.split('.');
    let live = true;
    specs(book).then((s) => live && setUri(`data:image/svg+xml;utf8,${encodeURIComponent(verseArt(s[+chapter - 1]?.[+verse - 1] ?? '', verseRef))}`));
    return () => { live = false; };
  }, [verseRef]);
  // shortcut: data-URI SVG renders on web only; native needs react-native-svg (SvgXml) when the Android app comes.
  return uri ? <Image source={{ uri }} style={StyleSheet.absoluteFill} resizeMode="cover" accessible={false} /> : null;
}
