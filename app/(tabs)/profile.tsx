import { SymbolView, SymbolViewProps } from 'expo-symbols';
import { ReactNode, useEffect, useState } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import { BOOKS } from '@/constants/books';
import { TRANSLATIONS, TranslationId } from '@/lib/bible';
import { Lang } from '@/lib/i18n';
import { disablePush, enablePush, pushState, PushState, syncPush } from '@/lib/push';
import { useStore } from '@/lib/store';
import { loginErrorFromUrl, signInWithEmail, signInWithGoogle, supabase } from '@/lib/supabase';

type C = (typeof Colors)['light'];

export default function ProfileScreen() {
  const c = Colors[useColorScheme()];
  const { t, lang, setLang, translation, translationChoice, setTranslation, user, progress, marks } = useStore();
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
  const started = BOOKS.filter((b) => progress[b.code]);
  const name = guest ? t.guestName : user!.email ?? '';

  return (
    <ScrollView contentContainerStyle={styles.wrap}>
      <View style={styles.hero}>
        <View style={[styles.avatar, { backgroundColor: c.card, borderColor: c.tint }]}>
          {guest ? <Icon name={{ ios: 'person.fill', android: 'person', web: 'person' }} color={c.tint} size={34} />
            : <Text style={[styles.avatarText, { color: c.tint }]}>{name[0]?.toUpperCase()}</Text>}
        </View>
        <Text style={[styles.name, { color: c.text }]} numberOfLines={1}>{name}</Text>
        {guest && <Text style={[styles.small, { color: c.muted, textAlign: 'center' }]}>{supabase ? t.guest : t.offline}</Text>}
      </View>

      <View style={styles.stats}>
        <Stat c={c} value={count('like')} label={t.liked} />
        <Stat c={c} value={count('bookmark')} label={t.bookmarks} />
        <Stat c={c} value={started.length} label={t.booksStarted} />
      </View>

      {supabase && (
        <Section c={c} title={t.account}>
          {guest ? (
            <View style={styles.pad}>
              {existing && <Text style={[styles.small, { color: c.muted }]}>{t.existingAccount}</Text>}
              <Button c={c} primary label={t.google} onPress={() => run(() => signInWithGoogle(link))} />
              <View style={styles.orRow}>
                <View style={[styles.line, { backgroundColor: c.muted }]} />
                <Text style={[styles.small, { color: c.muted }]}>{t.or}</Text>
                <View style={[styles.line, { backgroundColor: c.muted }]} />
              </View>
              <TextInput value={email} onChangeText={setEmail} placeholder={t.email} placeholderTextColor={c.muted}
                keyboardType="email-address" autoCapitalize="none" autoComplete="email" accessibilityLabel={t.email}
                style={[styles.input, { color: c.text, borderColor: c.muted }]} />
              <Button c={c} label={t.sendLink} onPress={() => run(() => signInWithEmail(email.trim(), link), t.linkSent)} />
              <Pressable onPress={() => setExisting(!existing)} accessibilityRole="button" style={styles.center}>
                <Text style={[styles.small, { color: c.tint, fontWeight: '600' }]}>{existing ? t.newAccount : t.existingAccount}</Text>
              </Pressable>
            </View>
          ) : (
            <Row c={c} icon={{ ios: 'rectangle.portrait.and.arrow.right', android: 'logout', web: 'logout' }}
              label={t.signOut} onPress={() => run(() => supabase!.auth.signOut())} />
          )}
          {status && <Text style={[styles.small, styles.note, { color: c.muted }]}>{status}</Text>}
        </Section>
      )}

      {push !== 'unsupported' && user && (
        <Section c={c} title={t.notifications}>
          <Row c={c} icon={{ ios: 'bell', android: 'notifications', web: 'notifications' }} label={t.dailyPush}
            sub={push === 'ios-install' ? t.pushIosInstall : push === 'denied' ? t.pushDenied : push === 'on' ? t.pushOn : t.pushOff}
            right={push !== 'ios-install' && (
              <Toggle c={c} on={push === 'on'} disabled={push === 'denied'} onPress={togglePush} label={t.dailyPush} />
            )} />
          {pushError && <Text style={[styles.small, styles.note, { color: c.muted }]}>{pushError}</Text>}
        </Section>
      )}

      <Section c={c} title={t.language}>
        <View style={[styles.segment, { backgroundColor: c.background }]}>
          {(['de', 'en'] as Lang[]).map((l) => (
            <Pressable key={l} onPress={() => setLang(l)} accessibilityRole="button" aria-selected={l === lang}
              style={[styles.segmentItem, l === lang && { backgroundColor: c.tint }]}>
              <Text style={{ color: l === lang ? '#fff' : c.text, fontWeight: '600' }}>{l === 'de' ? 'Deutsch' : 'English'}</Text>
            </Pressable>
          ))}
        </View>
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
        {/* shortcut: counts chapters up to the furthest one reached per book, not chapters actually read; track read chapters if users jump around a lot. */}
        <Progress c={c} label={t.wholeBible} done={started.reduce((n, b) => n + progress[b.code].chapter, 0)}
          total={BOOKS.reduce((n, b) => n + chapters[b.code], 0)} />
        {started.length === 0 && <Text style={[styles.small, styles.note, { color: c.muted, paddingTop: 0 }]}>{t.noProgress}</Text>}
      </Section>
    </ScrollView>
  );
}

function Icon({ name, color, size = 22 }: { name: SymbolViewProps['name']; color: string; size?: number }) {
  return <SymbolView name={name} tintColor={color} size={size} />;
}

function Stat({ c, value, label }: { c: C; value: number; label: string }) {
  return (
    <View style={[styles.stat, { backgroundColor: c.card }]}>
      <Text style={[styles.statValue, { color: c.text }]}>{value}</Text>
      <Text style={[styles.small, { color: c.muted }]} numberOfLines={1}>{label}</Text>
    </View>
  );
}

function Toggle({ c, on, disabled, onPress, label }: { c: C; on: boolean; disabled?: boolean; onPress: () => void; label: string }) {
  const [x] = useState(() => new Animated.Value(on ? 1 : 0));
  useEffect(() => {
    Animated.spring(x, { toValue: on ? 1 : 0, useNativeDriver: false, bounciness: 6, speed: 18 }).start();
  }, [on, x]);
  return (
    <Pressable onPress={onPress} accessibilityRole="switch" accessibilityLabel={label}
      aria-checked={on} aria-disabled={disabled} hitSlop={8} style={{ opacity: disabled ? 0.4 : 1 }}>
      <Animated.View style={[styles.track, {
        backgroundColor: x.interpolate({ inputRange: [0, 1], outputRange: [c.background, c.tint] }),
        borderColor: x.interpolate({ inputRange: [0, 1], outputRange: [c.muted, c.tint] }),
      }]}>
        <Animated.View style={[styles.thumb, {
          backgroundColor: x.interpolate({ inputRange: [0, 1], outputRange: [c.muted, '#fff'] }),
          transform: [{ translateX: x.interpolate({ inputRange: [0, 1], outputRange: [0, 22] }) }],
        }]} />
      </Animated.View>
    </Pressable>
  );
}

function Progress({ c, label, done, total }: { c: C; label: string; done: number; total: number }) {
  const { t } = useStore();
  const pct = (done / total) * 100;
  // Below 1 % show one decimal so the first chapters of the whole Bible still move the number.
  const shown = pct > 0 && pct < 1 ? pct.toFixed(1) : Math.round(pct);
  return (
    <View style={[styles.progress, { borderTopColor: c.background }]}>
      <View style={styles.progressHead}>
        <Text style={{ color: c.text, fontWeight: '700', fontSize: 17 }}>{label}</Text>
        <Text style={[styles.small, { color: c.muted }]}>{done}/{total} {t.chapters} · {shown}%</Text>
      </View>
      <View style={[styles.bar, { backgroundColor: c.background }]}>
        <View style={{ width: `${Math.max(pct, done ? 1 : 0)}%`, height: '100%', backgroundColor: c.tint, borderRadius: 5 }} />
      </View>
    </View>
  );
}

function Section({ c, title, footer, children }: { c: C; title: string; footer?: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: c.muted }]} accessibilityRole="header">{title}</Text>
      <View style={[styles.card, { backgroundColor: c.card }]}>{children}</View>
      {footer && <Text style={[styles.small, styles.footer, { color: c.muted }]}>{footer}</Text>}
    </View>
  );
}

function Row({ c, icon, label, sub, right, onPress, selected }: {
  c: C; icon?: SymbolViewProps['name']; label: string; sub?: string; right?: ReactNode; onPress?: () => void; selected?: boolean;
}) {
  return (
    // Not `disabled` when there is no onPress: on web that would also disable a Switch inside the row.
    <Pressable onPress={onPress} accessibilityRole={onPress ? 'button' : undefined}
      aria-selected={selected} style={({ pressed }) => [styles.row, { borderTopColor: c.background, opacity: pressed && onPress ? 0.6 : 1 }]}>
      {icon && <Icon name={icon} color={c.tint} />}
      <View style={styles.flex}>
        <Text style={{ color: c.text, fontSize: 16 }}>{label}</Text>
        {sub && <Text style={[styles.small, { color: c.muted, marginTop: 2 }]}>{sub}</Text>}
      </View>
      {right}
      {selected !== undefined && (
        <View style={[styles.radio, { borderColor: selected ? c.tint : c.muted, backgroundColor: selected ? c.tint : 'transparent' }]}>
          {selected && <Icon name={{ ios: 'checkmark', android: 'check', web: 'check' }} color="#fff" size={14} />}
        </View>
      )}
    </Pressable>
  );
}

function Button({ c, label, onPress, primary }: { c: C; label: string; onPress: () => void; primary?: boolean }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button"
      style={({ pressed }) => [styles.button, primary ? { backgroundColor: c.tint } : { borderWidth: 1, borderColor: c.tint }, { opacity: pressed ? 0.7 : 1 }]}>
      <Text style={{ color: primary ? '#fff' : c.tint, fontWeight: '700', textAlign: 'center', fontSize: 15 }}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: 16, paddingBottom: 40, gap: 24, maxWidth: 560, width: '100%', alignSelf: 'center' },
  hero: { alignItems: 'center', gap: 8, paddingTop: 8, paddingHorizontal: 12 },
  avatar: { width: 84, height: 84, borderRadius: 42, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 34, fontWeight: '700' },
  name: { fontSize: 22, fontWeight: '700', maxWidth: '100%' },
  small: { fontSize: 13, lineHeight: 18 },
  stats: { flexDirection: 'row', gap: 10 },
  stat: { flex: 1, borderRadius: 16, paddingVertical: 14, alignItems: 'center', gap: 2 },
  statValue: { fontSize: 22, fontWeight: '700' },
  section: { gap: 8 },
  sectionTitle: { fontSize: 12, fontWeight: '700', letterSpacing: 1.2, textTransform: 'uppercase', marginLeft: 4 },
  card: { borderRadius: 16, overflow: 'hidden' },
  footer: { marginHorizontal: 4 },
  note: { padding: 16 },
  pad: { padding: 16, gap: 12 },
  center: { alignItems: 'center', paddingVertical: 4 },
  orRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  line: { flex: 1, height: StyleSheet.hairlineWidth, opacity: 0.5 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, paddingHorizontal: 16, borderTopWidth: 1, marginTop: -1 },
  flex: { flex: 1 },
  track: { width: 54, height: 32, borderRadius: 16, borderWidth: 1.5, padding: 3, justifyContent: 'center' },
  thumb: { width: 23, height: 23, borderRadius: 12, boxShadow: '0 1px 4px rgba(0,0,0,0.3)' },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  segment: { flexDirection: 'row', margin: 8, borderRadius: 12, padding: 4 },
  segmentItem: { flex: 1, paddingVertical: 10, borderRadius: 9, alignItems: 'center' },
  button: { paddingVertical: 14, borderRadius: 12 },
  input: { fontSize: 16, padding: 14, borderRadius: 12, borderWidth: 1 },
  progress: { padding: 16, gap: 8, borderTopWidth: 1, marginTop: -1 },
  progressHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  bar: { height: 10, borderRadius: 5, overflow: 'hidden' },
});
