import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { Button, C, Icon, Row, Section, Segment, ui } from '@/components/ui';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import { BOOKS } from '@/constants/books';
import { makeRef, refLabel, TRANSLATIONS, TranslationId } from '@/lib/bible';
import { Lang } from '@/lib/i18n';
import { disablePush, enablePush, pushState, PushState, syncPush } from '@/lib/push';
import { useStore } from '@/lib/store';
import { loginErrorFromUrl, signInWithEmail, signInWithGoogle, supabase } from '@/lib/supabase';

export default function ProfileScreen() {
  const c = Colors[useColorScheme()];
  const { t, lang, setLang, translation, translationChoice, setTranslation, showArt, setShowArt, user, marks, readChapters, progress } = useStore();
  const [now, setNow] = useState(() => Date.now());
  useFocusEffect(useCallback(() => setNow(Date.now()), [])); // tabs stay mounted: refresh "vor 2 Stunden" on every visit
  const last = Object.entries(progress).sort((a, b) => b[1].updated_at.localeCompare(a[1].updated_at))[0];
  const chapters = TRANSLATIONS[translation].chapters;
  const [email, setEmail] = useState('');
  const [existing, setExisting] = useState(false);
  const [status, setStatus] = useState<string | undefined>(() => {
    const e = loginErrorFromUrl();
    return e && `${t.error}: ${e}`;
  });
  const guest = !user || !!user.is_anonymous;
  // Guests link their account (same user id); "existing account" signs in fresh instead.
  const link = guest && !existing;

  const run = (fn: () => Promise<unknown>, done?: string) =>
    fn().then(() => setStatus(done), (e: Error) => setStatus(`${t.error}: ${e.message}`));

  const [push, setPush] = useState<PushState>('unsupported');
  const [pushError, setPushError] = useState<string>();
  useEffect(() => {
    pushState().then(setPush, () => setPush('unsupported'));
  }, []);
  useEffect(() => {
    if (push === 'on') syncPush(lang, translation).catch(console.error);
  }, [push, lang, translation]);
  const togglePush = async () => {
    setPushError(undefined);
    // The user may have allowed notifications in the site settings since this screen opened.
    const now = push === 'denied' ? await pushState() : push;
    if (now === 'denied') return setPush(now);
    (now === 'on' ? disablePush() : enablePush(user!.id, lang, translation))
      .then(setPush, (e: Error) => setPushError(`${t.error}: ${e.message}`));
  };

  const count = (kind: string) => [...marks].filter((m) => m.startsWith(`${kind}:`)).length;
  const read = [...readChapters].filter((k) => k.split('.')[0] in chapters).length;
  const name = guest ? t.guestName : user!.email ?? '';

  return (
    <ScrollView contentContainerStyle={ui.wrap}>
      <View style={styles.hero}>
        <View style={[styles.avatar, { backgroundColor: c.card, borderColor: c.tint }]}>
          {guest ? <Icon name={{ ios: 'person.fill', android: 'person', web: 'person' }} color={c.tint} size={34} />
            : <Text style={[styles.avatarText, { color: c.tint }]}>{name[0]?.toUpperCase()}</Text>}
        </View>
        <Text style={[styles.name, { color: c.text }]} numberOfLines={1}>{name}</Text>
        {guest && <Text style={[ui.small, { color: c.muted, textAlign: 'center' }]}>{supabase ? t.guest : t.offline}</Text>}
      </View>

      <View style={styles.stats}>
        <Stat c={c} value={count('like')} label={t.liked} />
        <Stat c={c} value={count('bookmark')} label={t.bookmarks} />
        <Stat c={c} value={read} label={t.chaptersReadTile} />
      </View>

      {supabase && (
        <Section c={c} title={t.account}>
          {guest ? (
            <View style={ui.pad}>
              {existing && <Text style={[ui.small, { color: c.muted }]}>{t.existingAccount}</Text>}
              <Button c={c} primary label={t.google} onPress={() => run(() => signInWithGoogle(link))} />
              <View style={styles.orRow}>
                <View style={[styles.line, { backgroundColor: c.muted }]} />
                <Text style={[ui.small, { color: c.muted }]}>{t.or}</Text>
                <View style={[styles.line, { backgroundColor: c.muted }]} />
              </View>
              <TextInput value={email} onChangeText={setEmail} placeholder={t.email} placeholderTextColor={c.muted}
                keyboardType="email-address" autoCapitalize="none" autoComplete="email" accessibilityLabel={t.email}
                style={[styles.input, { color: c.text, borderColor: c.muted }]} />
              <Button c={c} label={t.sendLink} onPress={() => run(() => signInWithEmail(email.trim(), link), t.linkSent)} />
              <Pressable onPress={() => setExisting(!existing)} accessibilityRole="button" style={styles.center}>
                <Text style={[ui.small, { color: c.tint, fontWeight: '600' }]}>{existing ? t.newAccount : t.existingAccount}</Text>
              </Pressable>
            </View>
          ) : (
            <Row c={c} icon={{ ios: 'rectangle.portrait.and.arrow.right', android: 'logout', web: 'logout' }}
              label={t.signOut} onPress={() => run(() => supabase!.auth.signOut())} />
          )}
          {status && <Text style={[ui.small, ui.note, { color: c.muted }]}>{status}</Text>}
        </Section>
      )}

      {push !== 'unsupported' && user && (
        <Section c={c} title={t.notifications}>
          <Row c={c} icon={{ ios: 'bell', android: 'notifications', web: 'notifications' }} label={t.dailyPush}
            sub={push === 'ios-install' ? t.pushIosInstall : push === 'denied' ? t.pushDenied : push === 'on' ? t.pushOn : t.pushOff}
            right={push !== 'ios-install' && (
              <Segment c={c} compact dimmed={push === 'denied'} value={push === 'on' ? 'on' : 'off'} onChange={togglePush}
                options={[{ value: 'off', label: t.off }, { value: 'on', label: t.on }]} />
            )} />
          {pushError && <Text style={[ui.small, ui.note, { color: c.muted }]}>{pushError}</Text>}
        </Section>
      )}

      <Section c={c} title={t.display}>
        <Row c={c} icon={{ ios: 'photo', android: 'image', web: 'image' }} label={t.artImages} sub={t.artSub}
          right={<Segment c={c} compact value={showArt ? 'on' : 'off'} onChange={(v) => setShowArt(v === 'on')}
            options={[{ value: 'off', label: t.off }, { value: 'on', label: t.on }]} />} />
      </Section>

      <Section c={c} title={t.language}>
        <Segment<Lang> c={c} value={lang} onChange={setLang} options={[{ value: 'de', label: 'Deutsch' }, { value: 'en', label: 'English' }]} />
      </Section>

      <Section c={c} title={t.translation} footer={`${TRANSLATIONS[translation].name}: ${TRANSLATIONS[translation].source}`}>
        <Row c={c} label={t.autoTranslation} sub={translationChoice === null ? TRANSLATIONS[translation].name : undefined}
          onPress={() => setTranslation(null)} selected={translationChoice === null} />
        {(Object.keys(TRANSLATIONS) as TranslationId[]).map((id) => (
          <Row key={id} c={c} label={TRANSLATIONS[id].name} sub={TRANSLATIONS[id].lang === 'de' ? 'Deutsch' : 'English'}
            onPress={() => setTranslation(id)} selected={translationChoice === id} />
        ))}
      </Section>

      <Section c={c} title={t.progress}>
        <Progress c={c} label={t.wholeBible} done={read}
          total={BOOKS.reduce((n, b) => n + chapters[b.code], 0)} />
        {last && (
          <Text style={[ui.small, ui.note, { color: c.muted, paddingTop: 0 }]}>
            {t.lastRead}: <Text style={{ color: c.text }}>{refLabel(makeRef(last[0], last[1].chapter, last[1].verse), lang)}</Text>
            {' · '}{timeAgo(last[1].updated_at, now, lang, t.justNow)}
          </Text>
        )}
        {read === 0 && <Text style={[ui.small, ui.note, { color: c.muted, paddingTop: 0 }]}>{t.noProgress}</Text>}
      </Section>
    </ScrollView>
  );
}


function Stat({ c, value, label }: { c: C; value: number; label: string }) {
  return (
    <View style={[styles.stat, { backgroundColor: c.card }]}>
      <Text style={[styles.statValue, { color: c.text }]}>{value}</Text>
      <Text style={[ui.small, { color: c.muted }]} numberOfLines={1}>{label}</Text>
    </View>
  );
}

// "vor 2 Stunden", "gestern", "vor 3 Tagen"
function timeAgo(iso: string, now: number, lang: Lang, justNow: string) {
  const min = Math.round((now - Date.parse(iso)) / 60000);
  const rtf = new Intl.RelativeTimeFormat(lang, { numeric: 'auto' });
  if (min < 1) return justNow;
  if (min < 60) return rtf.format(-min, 'minute');
  if (min < 24 * 60) return rtf.format(-Math.round(min / 60), 'hour');
  return rtf.format(-Math.round(min / (24 * 60)), 'day');
}

function Progress({ c, label, done, total }: { c: C; label: string; done: number; total: number }) {
  const { t, lang } = useStore();
  const pct = (done / total) * 100;
  // Below 1 % show one decimal so the first chapters of the whole Bible still move the number.
  const shown = (pct > 0 && pct < 1 ? Math.round(pct * 10) / 10 : Math.round(pct)).toLocaleString(lang);
  return (
    <View style={[styles.progress, { borderTopColor: c.background }]}>
      <View style={styles.progressHead}>
        <Text style={{ color: c.text, fontWeight: '700', fontSize: 17 }}>{label}</Text>
        <Text style={[ui.small, { color: c.muted }]}>{done}/{total} {t.chapters} {t.chaptersRead} · {shown}%</Text>
      </View>
      <View style={[styles.bar, { backgroundColor: c.background }]}>
        <View style={{ width: `${Math.max(pct, done ? 1 : 0)}%`, height: '100%', backgroundColor: c.tint, borderRadius: 5 }} />
      </View>
    </View>
  );
}




const styles = StyleSheet.create({
  hero: { alignItems: 'center', gap: 8, paddingTop: 8, paddingHorizontal: 12 },
  avatar: { width: 84, height: 84, borderRadius: 42, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 34, fontWeight: '700' },
  name: { fontSize: 22, fontWeight: '700', maxWidth: '100%' },
  stats: { flexDirection: 'row', gap: 10 },
  stat: { flex: 1, borderRadius: 16, paddingVertical: 14, alignItems: 'center', gap: 2 },
  statValue: { fontSize: 22, fontWeight: '700' },
  center: { alignItems: 'center', paddingVertical: 4 },
  orRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  line: { flex: 1, height: StyleSheet.hairlineWidth, opacity: 0.5 },
  input: { fontSize: 16, padding: 14, borderRadius: 12, borderWidth: 1 },
  progress: { padding: 16, gap: 8, borderTopWidth: 1, marginTop: -1 },
  progressHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  bar: { height: 10, borderRadius: 5, overflow: 'hidden' },
});
