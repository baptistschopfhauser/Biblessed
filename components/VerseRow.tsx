import { router } from 'expo-router';
import { Pressable, StyleSheet, Text } from 'react-native';

import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import { refLabel, Verse } from '@/lib/bible';
import { useStore } from '@/lib/store';

// List item that opens the verse to read (without moving your place in the Lesen tab).
export default function VerseRow({ verse }: { verse: Verse }) {
  const c = Colors[useColorScheme()];
  const { lang } = useStore();
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/passage', params: { ref: verse.ref } })}
      style={({ pressed }) => [styles.row, { backgroundColor: c.card, opacity: pressed ? 0.7 : 1 }]}>
      <Text style={[styles.ref, { color: c.tint }]}>{refLabel(verse.ref, lang)}</Text>
      <Text style={{ color: c.text, fontSize: 16, lineHeight: 23 }} numberOfLines={4}>{verse.text}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { padding: 16, borderRadius: 12, marginBottom: 10 },
  ref: { fontWeight: '700', marginBottom: 4 },
});
