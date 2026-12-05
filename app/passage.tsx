import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text } from 'react-native';

import ChapterFeed from '@/components/ChapterFeed';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import { useStore } from '@/lib/store';

// A passage opened from search, Heute, Gespeichert or a plan: reading it never moves your place in the Lesen tab.
export default function PassageScreen() {
  const c = Colors[useColorScheme()];
  const { t, continueFrom } = useStore();
  const { ref } = useLocalSearchParams<{ ref: string }>();
  const [current, setCurrent] = useState(ref);
  if (!ref || !/^[0-9A-Z]{3}\.\d+\.\d+$/.test(ref)) return null;
  return (
    <>
      <Stack.Screen options={{
        headerRight: () => (
          <Pressable accessibilityRole="button" hitSlop={8} style={{ marginRight: 16, borderWidth: 1, borderColor: c.tint, borderRadius: 10, paddingVertical: 6, paddingHorizontal: 12 }}
            onPress={() => {
              continueFrom(current);
              router.navigate('/');
            }}>
            <Text style={{ color: c.tint, fontWeight: '700', fontSize: 13 }}>{t.continueHere}</Text>
          </Pressable>
        ),
      }} />
      <ChapterFeed start={ref} onVisible={(v) => setCurrent(v.ref)} />
    </>
  );
}
