import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { FlatList, Platform, StyleSheet, Text, TextInput, View } from 'react-native';

import { Button, ui } from '@/components/ui';
import { useColorScheme } from '@/components/useColorScheme';
import VerseRow from '@/components/VerseRow';
import Colors from '@/constants/Colors';
import { bookByCode } from '@/constants/books';
import { isChapterQuery, search, Verse } from '@/lib/bible';
import { useStore } from '@/lib/store';

export default function SearchScreen() {
  const c = Colors[useColorScheme()];
  const { t, lang, translation } = useStore();
  const [query, setQuery] = useState('');
  // Results are tagged with the query they belong to, so a stale "no results" never shows while searching.
  const [found, setFound] = useState<{ query: string; results: Verse[] }>();

  useEffect(() => {
    let alive = true;
    const id = setTimeout(() => search(translation, query).then((results) => alive && setFound({ query, results })), 300);
    return () => {
      alive = false;
      clearTimeout(id);
    };
  }, [query, translation]);

  const results = found?.query === query ? found.results : undefined;
  const chapter = results && results.length > 1 && isChapterQuery(query) ? results[0] : undefined;
  const hint = !query.trim() ? t.searchHint : !results ? t.searching : results.length === 0 ? t.noResults : undefined;
  return (
    <View style={styles.wrap}>
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder={t.searchPlaceholder}
        placeholderTextColor={c.muted}
        accessibilityLabel={t.search}
        autoCorrect={false}
        style={[styles.input, { color: c.text, backgroundColor: c.card }]}
      />
      {hint && <Text style={{ color: c.muted, marginTop: 8 }}>{hint}</Text>}
      <FlatList data={results} keyExtractor={(v) => v.ref} renderItem={({ item }) => <VerseRow verse={item} />}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={chapter && (
          <View style={styles.head}>
            <Text style={[ui.sectionTitle, { color: c.muted }]} accessibilityRole="header">{t.wholeChapter}</Text>
            <View style={[styles.card, { backgroundColor: c.card }]}>
              <Text style={{ color: c.tint, fontWeight: '700' }}>{bookByCode(chapter.book)?.[lang]} {chapter.chapter}</Text>
              <Text style={[styles.text, { color: c.text }]} numberOfLines={6}>
                {results!.map((v) => (
                  <Text key={v.ref}><Text style={[styles.num, { color: c.muted }]}>{v.verse} </Text>{v.text} </Text>
                ))}
              </Text>
              <Button c={c} label={t.readChapter} onPress={() => router.push({ pathname: '/chapter', params: { book: chapter.book, chapter: chapter.chapter } })} />
            </View>
            <Text style={[ui.sectionTitle, styles.second, { color: c.muted }]} accessibilityRole="header">{t.singleVerses}</Text>
          </View>
        )} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, padding: 16, gap: 12, maxWidth: 720, width: '100%', alignSelf: 'center' },
  input: { fontSize: 17, padding: 14, borderRadius: 12 },
  head: { gap: 8, marginBottom: 8 },
  card: { borderRadius: 16, padding: 16, gap: 12 },
  text: { fontSize: 17, lineHeight: 27, fontFamily: Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia, serif' }) },
  num: { fontSize: 12 },
  second: { marginTop: 16 },
});
