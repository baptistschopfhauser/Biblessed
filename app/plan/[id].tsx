import { router, Stack, useLocalSearchParams } from 'expo-router';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { Button, Icon, ui } from '@/components/ui';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import { makeRef } from '@/lib/bible';
import { dayLabel, newPlan, PlanId, PLANS, planDays } from '@/lib/plans';
import { useStore } from '@/lib/store';

// All days of a reading plan: tick days off, tap a day to read it.
export default function PlanScreen() {
  const c = Colors[useColorScheme()];
  const { t, lang, translation, plans, setPlan } = useStore();
  const { id } = useLocalSearchParams<{ id: PlanId }>();
  if (!(id in PLANS)) return null;
  const state = plans[id];
  const days = planDays(id, translation);
  const toggle = (d: number) =>
    state && setPlan(id, { ...state, done: state.done.includes(d) ? state.done.filter((x) => x !== d) : [...state.done, d] });

  return (
    <>
      <Stack.Screen options={{ title: PLANS[id][lang] }} />
      <FlatList
        data={days}
        keyExtractor={(_, i) => String(i)}
        contentContainerStyle={[ui.wrap, { gap: 8 }]}
        ListHeaderComponent={
          <View style={{ gap: 12, marginBottom: 8 }}>
            <Text style={[ui.small, { color: c.muted }]}>
              {state ? `${state.done.length}/${days.length} · ${t.nDays(days.length)}` : t.nDays(days.length)}
            </Text>
            {state
              ? <Button c={c} label={t.stopPlan} onPress={() => setPlan(id, null)} />
              : <Button c={c} primary label={t.startPlan} onPress={() => setPlan(id, newPlan())} />}
          </View>
        }
        renderItem={({ item, index }) => {
          const done = !!state?.done.includes(index);
          return (
            <View style={[styles.day, { backgroundColor: c.card }]}>
              {state && (
                <Pressable onPress={() => toggle(index)} accessibilityRole="checkbox" aria-checked={done} hitSlop={8}
                  accessibilityLabel={t.markDone} style={[styles.check, { borderColor: done ? c.tint : c.muted, backgroundColor: done ? c.tint : 'transparent' }]}>
                  {done && <Icon name={{ ios: 'checkmark', android: 'check', web: 'check' }} color="#fff" size={14} />}
                </Pressable>
              )}
              <Pressable style={ui.flex} accessibilityRole="button"
                onPress={() => router.push({ pathname: '/passage', params: { ref: makeRef(item[0].book, item[0].chapter, 1) } })}>
                <Text style={[ui.small, { color: c.muted }]}>{t.dayOf(index + 1, days.length)}</Text>
                <Text style={{ color: c.text, fontSize: 16, opacity: done ? 0.5 : 1 }}>{dayLabel(item, lang)}</Text>
              </Pressable>
            </View>
          );
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  day: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, borderRadius: 12 },
  check: { width: 24, height: 24, borderRadius: 7, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
});
