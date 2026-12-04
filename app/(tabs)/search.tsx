import { useEffect, useState } from 'react';
import { FlatList, StyleSheet, Text, TextInput, View } from 'react-native';

import { useColorScheme } from '@/components/useColorScheme';
import VerseRow from '@/components/VerseRow';
import Colors from '@/constants/Colors';
import { search, Verse } from '@/lib/bible';
import { useStore } from '@/lib/store';

export default function SearchScreen() {
  const c = Colors[useColorScheme()];
  const { t, translation } = useStore();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Verse[]>();

  useEffect(() => {
    let alive = true;
    const id = setTimeout(() => search(translation, query).then((r) => alive && setResults(r)), 300);
    return () => {
      alive = false;
      clearTimeout(id);
    };
  }, [query, translation]);

  const hint = query.trim().length < 3 ? t.searchHint : results?.length === 0 ? t.noResults : undefined;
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
      <FlatList data={results} keyExtractor={(v) => v.ref} renderItem={({ item }) => <VerseRow verse={item} />} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, padding: 16, gap: 12, maxWidth: 720, width: '100%', alignSelf: 'center' },
  input: { fontSize: 17, padding: 14, borderRadius: 12 },
});
