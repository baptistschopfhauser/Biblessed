import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button, C, Icon, Row, Section, ui } from '@/components/ui';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import { getVerse, makeRef, refLabel, Verse, verseOfTheDayRef } from '@/lib/bible';
import { citationLabel, getPassage, liturgicalDay } from '@/lib/liturgy';
import { dayLabel, nextDay, PlanId, PLANS, planDays } from '@/lib/plans';
import { useStore } from '@/lib/store';

const LIT_COLORS: Record<string, string> = { purple: '#7B4FA8', white: '#F4EFE2', red: '#C0392B', green: '#3E8E4A', rose: '#E39AB7' };
const serif = Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia, serif' });
const open = (ref: string) => router.push({ pathname: '/passage', params: { ref } });

// Today: the liturgical day with its Gospel and saints, the verse of the day and the reading plans.
export default function TodayScreen() {
  const c = Colors[useColorScheme()];
  const { t, lang, translation, plans } = useStore();
  const [date] = useState(() => new Date());
  const day = liturgicalDay(date, lang);
  const [gospel, setGospel] = useState<Verse[]>([]);
  const [verse, setVerse] = useState<Verse>();

  useEffect(() => {
    if (day.gospel) getPassage(translation, day.gospel).then(setGospel, console.error);
  }, [translation, day.gospel]);
  useEffect(() => {
    getVerse(translation, verseOfTheDayRef(date)).then(setVerse);
  }, [translation, date]);

  const active = (Object.keys(PLANS) as PlanId[]).filter((id) => plans[id]);
  const inactive = (Object.keys(PLANS) as PlanId[]).filter((id) => !plans[id]);

  return (
    <ScrollView contentContainerStyle={ui.wrap}>
      <View style={styles.head}>
        <Text style={[styles.date, { color: c.muted }]}>
          {date.toLocaleDateString(lang === 'de' ? 'de-DE' : 'en-US', { weekday: 'long', day: 'numeric', month: 'long' })}
        </Text>
        <Text style={[styles.title, { color: c.text }]} accessibilityRole="header">{day.title}</Text>
        <View style={styles.meta}>
          <View style={[styles.dot, { backgroundColor: LIT_COLORS[day.color], borderColor: c.muted }]} />
          <Text style={[ui.small, { color: c.muted }]}>{t.yearCycle(day.cycle, day.weekdayCycle)}</Text>
        </View>
      </View>

      {day.gospel && (
        <Section c={c} title={t.gospelOfDay}>
          <View style={ui.pad}>
            <Text style={[styles.cite, { color: c.tint }]}>{citationLabel(day.gospel, lang)}</Text>
            <Text style={[styles.body, { color: c.text }]}>
              {gospel.map((v) => (
                <Text key={v.ref}><Text style={[styles.num, { color: c.muted }]}>{v.verse} </Text>{v.text} </Text>
              ))}
            </Text>
            {gospel[0] && <Button c={c} label={t.openInReader} onPress={() => open(gospel[0].ref)} />}
          </View>
        </Section>
      )}

      <Section c={c} title={t.saintsOfDay}>
        {day.saints.length ? day.saints.map((s) => (
          <Row key={s.en} c={c} label={s[lang]} sub={t.ranks[s.rank]}
            right={<View style={[styles.dot, { backgroundColor: LIT_COLORS[s.color] ?? LIT_COLORS.white, borderColor: c.muted }]} />} />
        )) : <Text style={[ui.small, ui.note, { color: c.muted }]}>{t.noSaints}</Text>}
      </Section>

      {verse && (
        <Section c={c} title={t.verseOfTheDay}>
          <View style={ui.pad}>
            <Text style={[styles.verse, { color: c.text }]}>{verse.text}</Text>
            <Text style={[ui.small, { color: c.muted }]}>{refLabel(verse.ref, lang)}</Text>
            <Button c={c} label={t.randomVerses} onPress={() => router.push('/random')} />
          </View>
        </Section>
      )}

      <Section c={c} title={t.readingPlans}>
        {active.map((id) => <PlanToday key={id} c={c} id={id} />)}
        {inactive.map((id) => (
          <Row key={id} c={c} icon={{ ios: 'book.closed', android: 'auto_stories', web: 'auto_stories' }} label={PLANS[id][lang]}
            sub={t.nDays(PLANS[id].days)}
            onPress={() => router.push({ pathname: '/plan/[id]', params: { id } })}
            right={<Icon name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }} color={c.muted} size={18} />} />
        ))}
      </Section>
    </ScrollView>
  );
}

function PlanToday({ c, id }: { c: C; id: PlanId }) {
  const { t, lang, translation, plans, setPlan } = useStore();
  const state = plans[id]!;
  const days = planDays(id, translation);
  const d = nextDay(state, days.length);
  return (
    <View style={[ui.pad, styles.plan, { borderTopColor: c.background }]}>
      <View style={styles.planHead}>
        <Text style={{ color: c.text, fontWeight: '700', fontSize: 16, flex: 1 }}
          onPress={() => router.push({ pathname: '/plan/[id]', params: { id } })}>{PLANS[id][lang]}</Text>
        <Text style={[ui.small, { color: c.muted }]}>{d === undefined ? '✓' : t.dayOf(d + 1, days.length)}</Text>
      </View>
      <View style={[styles.bar, { backgroundColor: c.background }]}>
        <View style={{ width: `${(state.done.length / days.length) * 100}%`, height: '100%', backgroundColor: c.tint, borderRadius: 3 }} />
      </View>
      {d === undefined ? <Text style={[ui.small, { color: c.muted }]}>{t.planFinished}</Text> : (
        <>
          <Text style={{ color: c.text, fontSize: 17 }}>{dayLabel(days[d], lang)}</Text>
          <View style={styles.buttons}>
            <Button c={c} primary label={t.read} style={ui.flex}
              onPress={() => open(makeRef(days[d][0].book, days[d][0].chapter, 1))} />
            <Button c={c} label={t.markDone} style={ui.flex} onPress={() => setPlan(id, { ...state, done: [...state.done, d] })} />
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  head: { gap: 6, paddingTop: 8, paddingHorizontal: 4 },
  date: { fontSize: 13, fontWeight: '700', letterSpacing: 1.2, textTransform: 'uppercase' },
  title: { fontSize: 26, fontWeight: '700', lineHeight: 32 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 12, height: 12, borderRadius: 6, borderWidth: StyleSheet.hairlineWidth },
  cite: { fontSize: 15, fontWeight: '700' },
  body: { fontSize: 17, lineHeight: 27, fontFamily: serif },
  num: { fontSize: 12 },
  verse: { fontSize: 19, lineHeight: 28, fontFamily: serif },
  plan: { borderTopWidth: 1, marginTop: -1 },
  planHead: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  bar: { height: 6, borderRadius: 3, overflow: 'hidden' },
  buttons: { flexDirection: 'row', gap: 10 },
});
