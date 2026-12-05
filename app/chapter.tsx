import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { NativeScrollEvent, NativeSyntheticEvent, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { minReadMs } from '@/components/ChapterFeed';
import { ui } from '@/components/ui';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import { bookByCode } from '@/constants/books';
import { getChapter, nextChapter, prevChapter, TRANSLATIONS, Verse } from '@/lib/bible';
import { useStore } from '@/lib/store';

// A whole chapter as flowing text, scrolled like a page (opened from "Ganzes Kapitel lesen" in the search).
export default function ChapterScreen() {
  const c = Colors[useColorScheme()];
  const { t, lang, translation, markRead } = useStore();
  const params = useLocalSearchParams<{ book: string; chapter: string }>();
  const book = bookByCode(params.book);
  const chapter = Number(params.chapter);
  const [verses, setVerses] = useState<Verse[]>([]);
  const [openedAt, setOpenedAt] = useState(0);
  const valid = !!book && chapter >= 1 && chapter <= TRANSLATIONS[translation].chapters[book.code];

  useEffect(() => {
    if (!valid) return;
    getChapter(translation, book.code, chapter).then((v) => {
      setVerses(v);
      setOpenedAt(Date.now());
    });
  }, [valid, book?.code, chapter, translation]);

  if (!valid) return null;
  const name = `${book[lang]} ${chapter}`;
  const prev = prevChapter(translation, book.code, chapter);
  const next = nextChapter(translation, book.code, chapter);
  const readLongEnough = () => verses.length > 0 && Date.now() - openedAt >= minReadMs(verses.length);
  const go = (to: { book: string; chapter: number }) => {
    // shortcut: a chapter too short to scroll counts only when you page on, not by just staying; add a timer if that matters.
    if (readLongEnough()) markRead(book.code, chapter);
    router.replace({ pathname: '/chapter', params: to });
  };
  const label = (to: { book: string; chapter: number }) => `${bookByCode(to.book)![lang]} ${to.chapter}`;

  // Counts as read at the bottom of the page, after the same least reading time as in the verse feed.
  const onScroll = ({ nativeEvent: e }: NativeSyntheticEvent<NativeScrollEvent>) => {
    const atEnd = e.contentOffset.y + e.layoutMeasurement.height >= e.contentSize.height - 120;
    if (atEnd && readLongEnough()) markRead(book.code, chapter);
  };

  return (
    <>
      <Stack.Screen options={{ title: name }} />
      <ScrollView contentContainerStyle={[ui.wrap, styles.wrap]} onScroll={onScroll} scrollEventThrottle={250} showsVerticalScrollIndicator={false}>
        <View style={{ gap: 4 }}>
          <Text style={[ui.sectionTitle, { color: c.muted, marginLeft: 0 }]}>{book[lang]}</Text>
          <Text style={[styles.title, { color: c.text }]} accessibilityRole="header">{t.chapterN(chapter)}</Text>
        </View>
        <Text style={[styles.text, { color: c.text }]}>
          {verses.map((v) => (
            <Text key={v.ref}><Text style={[styles.num, { color: c.tint }]}>{v.verse}</Text> {v.text} </Text>
          ))}
        </Text>
        <View style={styles.nav}>
          {prev && <NavButton c={c} label={`‹ ${label(prev)}`} onPress={() => go(prev)} />}
          {next && <NavButton c={c} label={`${label(next)} ›`} onPress={() => go(next)} />}
        </View>
      </ScrollView>
    </>
  );
}

function NavButton({ c, label, onPress }: { c: (typeof Colors)['light']; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [styles.navButton, { backgroundColor: c.card, opacity: pressed ? 0.7 : 1 }]}>
      <Text style={{ color: c.text, fontWeight: '600', fontSize: 14 }} numberOfLines={1}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: 24, paddingTop: 20 },
  title: { fontSize: 28, fontWeight: '700' },
  text: { fontSize: 19, lineHeight: 32, fontFamily: Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia, serif' }) },
  num: { fontSize: 12, fontWeight: '700' },
  nav: { flexDirection: 'row', gap: 10, marginTop: 8 },
  navButton: { flex: 1, padding: 14, borderRadius: 12, alignItems: 'center' },
});
