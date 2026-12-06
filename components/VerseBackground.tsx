import { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import { SvgXml } from 'react-native-svg';

// Generated SVGs (tools/bildgen/svgs.py) live in a Supabase Storage bucket or on a CDN; without the env var the bundled demo folder is used.
// shortcut: native apps need EXPO_PUBLIC_VERSE_BG_URL (the demo folder is relative to the website), set it when shipping Android.
const BASE = process.env.EXPO_PUBLIC_VERSE_BG_URL ?? `${process.env.EXPO_BASE_URL ?? ''}/verse-bg`;
const cache = new Map<string, string | null>();

// SVG source for a verse ("GEN.1.3" → GEN-1-3.svg), or null while loading and when the verse has none: the card then keeps its plain look.
export function useVerseBg(ref: string) {
  const id = ref.replace(/\./g, '-');
  const [xml, setXml] = useState<string | null>(cache.get(id) ?? null);
  useEffect(() => {
    if (cache.has(id)) return; // already in the initial state
    let alive = true;
    fetch(`${BASE}/${id}.svg`)
      .then((r) => (r.ok ? r.text() : null))
      .then((t) => {
        const svg = t?.includes('<svg') ? t : null; // a missing file may come back as the app's index.html
        cache.set(id, svg);
        if (alive) setXml(svg);
      })
      .catch(() => cache.set(id, null));
    return () => {
      alive = false;
    };
  }, [id]);
  return xml;
}

export default function VerseBackground({ xml }: { xml: string }) {
  return <SvgXml xml={xml} width="100%" height="100%" preserveAspectRatio="xMidYMid slice" style={StyleSheet.absoluteFill} />;
}
