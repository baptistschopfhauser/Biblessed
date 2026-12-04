import { useEffect, useState } from 'react';
import { SectionList, StyleSheet, Text, View } from 'react-native';

import { useColorScheme } from '@/components/useColorScheme';
import VerseRow from '@/components/VerseRow';
import Colors from '@/constants/Colors';
import { getVerse, Verse } from '@/lib/bible';
import { useStore } from '@/lib/store';

export default function SavedScreen() {
  const c = Colors[useColorScheme()];
  const { t, marks, translation } = useStore();
  const [verses, setVerses] = useState<Record<string, Verse>>({});

  useEffect(() => {
    const refs = [...new Set([...marks].map((m) => m.split(':')[1]))];
    Promise.all(refs.map((r) => getVerse(translation, r))).then((vs) =>
      setVerses(Object.fromEntries(vs.filter((v) => v !== undefined).map((v) => [v.ref, v]))));
  }, [marks, translation]);

  const section = (kind: string, title: string) => ({
    title,
    data: [...marks].filter((m) => m.startsWith(kind + ':')).map((m) => verses[m.split(':')[1]]).filter(Boolean).reverse(),
  });
  const sections = [section('bookmark', t.bookmarks), section('like', t.liked)].filter((s) => s.data.length);

  return (
    <View style={styles.wrap}>
      <SectionList
        sections={sections}
        keyExtractor={(v) => v.ref}
        renderItem={({ item }) => <VerseRow verse={item} />}
        renderSectionHeader={({ section }) => <Text style={[styles.header, { color: c.text }]}>{section.title}</Text>}
        ListEmptyComponent={<Text style={{ color: c.muted }}>{t.noSaved}</Text>}
        stickySectionHeadersEnabled={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, padding: 16, maxWidth: 720, width: '100%', alignSelf: 'center' },
  header: { fontSize: 20, fontWeight: '700', marginVertical: 10 },
});
