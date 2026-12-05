import { router } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import { BOOKS } from '@/constants/books';
import { TRANSLATIONS } from '@/lib/bible';
import { useStore } from '@/lib/store';

// Book list; tapping a book reveals its chapters, tapping a chapter continues your reading there.
export default function BooksScreen() {
  const c = Colors[useColorScheme()];
  const { lang, translation, continueFrom } = useStore();
  const [open, setOpen] = useState<string>();

  return (
    <FlatList
      data={BOOKS}
      keyExtractor={(b) => b.code}
      contentContainerStyle={styles.wrap}
      renderItem={({ item: b }) => (
        <View>
          <Pressable onPress={() => setOpen(open === b.code ? undefined : b.code)} accessibilityRole="button"
            aria-expanded={open === b.code} style={styles.book}>
            <Text style={{ color: c.text, fontSize: 18 }}>{b[lang]}</Text>
          </Pressable>
          {open === b.code && (
            <View style={styles.grid}>
              {Array.from({ length: TRANSLATIONS[translation].chapters[b.code] }, (_, i) => (
                <Pressable key={i} accessibilityRole="button"
                  onPress={() => {
                    continueFrom(`${b.code}.${i + 1}.1`); // picking a chapter in the Lesen tab moves your reading there
                    router.back();
                  }}
                  style={[styles.chapter, { backgroundColor: c.card }]}>
                  <Text style={{ color: c.text }}>{i + 1}</Text>
                </Pressable>
              ))}
            </View>
          )}
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  wrap: { padding: 16, maxWidth: 720, width: '100%', alignSelf: 'center' },
  book: { paddingVertical: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingBottom: 12 },
  chapter: { width: 48, height: 48, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
});
