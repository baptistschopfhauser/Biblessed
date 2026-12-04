import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import { BOOKS } from '@/constants/books';
import { TRANSLATIONS, TranslationId } from '@/lib/bible';
import { Lang } from '@/lib/i18n';
import { disablePush, enablePush, pushState, PushState, syncPush } from '@/lib/push';
import { useStore } from '@/lib/store';
import { signInWithEmail, signInWithGoogle, supabase } from '@/lib/supabase';

export default function ProfileScreen() {
  const c = Colors[useColorScheme()];
  const { t, lang, setLang, translation, translationChoice, setTranslation, user, progress } = useStore();
  const chapters = TRANSLATIONS[translation].chapters;
  const [email, setEmail] = useState('');
  const [existing, setExisting] = useState(false);
  const [status, setStatus] = useState<string>();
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
  const togglePush = () => {
    setPushError(undefined);
    (push === 'on' ? disablePush() : enablePush(user!.id, lang, translation))
      .then(setPush, (e: Error) => setPushError(`${t.error}: ${e.message}`));
  };

  return (
    <ScrollView contentContainerStyle={styles.wrap}>
      <H c={c}>{t.account}</H>
      {!supabase ? (
        <Text style={{ color: c.muted }}>{t.offline}</Text>
      ) : guest ? (
        <View style={styles.gap}>
          <Text style={{ color: c.muted }}>{existing ? t.existingAccount : t.guest}</Text>
          <Button c={c} primary label={t.google} onPress={() => run(() => signInWithGoogle(link))} />
          <TextInput value={email} onChangeText={setEmail} placeholder={t.email} placeholderTextColor={c.muted}
            keyboardType="email-address" autoCapitalize="none" autoComplete="email" accessibilityLabel={t.email}
            style={[styles.input, { color: c.text, backgroundColor: c.card }]} />
          <Button c={c} label={t.sendLink} onPress={() => run(() => signInWithEmail(email.trim(), link), t.linkSent)} />
          <Pressable onPress={() => setExisting(!existing)} accessibilityRole="button">
            <Text style={{ color: c.tint }}>{existing ? t.newAccount : t.existingAccount}</Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.gap}>
          <Text style={{ color: c.text }}>{t.signedInAs} {user.email}</Text>
          <Button c={c} label={t.signOut} onPress={() => run(() => supabase!.auth.signOut())} />
        </View>
      )}
      {status && <Text style={{ color: c.muted }}>{status}</Text>}

      {push !== 'unsupported' && user && (
        <>
          <H c={c}>{t.dailyPush}</H>
          <Text style={{ color: c.muted }}>
            {push === 'ios-install' ? t.pushIosInstall : push === 'denied' ? t.pushDenied : push === 'on' ? t.pushOn : t.pushOff}
          </Text>
          {(push === 'on' || push === 'off') && (
            <Button c={c} primary={push === 'off'} label={push === 'on' ? t.pushDisable : t.pushEnable} onPress={togglePush} />
          )}
          {pushError && <Text style={{ color: c.muted }}>{pushError}</Text>}
        </>
      )}

      <H c={c}>{t.language}</H>
      <View style={styles.row}>
        {(['de', 'en'] as Lang[]).map((l) => (
          <Button c={c} key={l} primary={l === lang} label={l === 'de' ? 'Deutsch' : 'English'} onPress={() => setLang(l)} />
        ))}
      </View>

      <H c={c}>{t.translation}</H>
      <View style={styles.gap}>
        <Button c={c} primary={translationChoice === null} label={t.autoTranslation} onPress={() => setTranslation(null)} />
        {(Object.keys(TRANSLATIONS) as TranslationId[]).map((id) => (
          <Button key={id} c={c} primary={translationChoice === id} label={TRANSLATIONS[id].name} onPress={() => setTranslation(id)} />
        ))}
      </View>
      <Text style={{ color: c.muted }}>{TRANSLATIONS[translation].name}: {TRANSLATIONS[translation].source}</Text>

      <H c={c}>{t.progress}</H>
      {BOOKS.filter((b) => progress[b.code]).map((b) => {
        const pct = Math.round((progress[b.code].chapter / chapters[b.code]) * 100);
        return (
          <View key={b.code} style={styles.gap}>
            <Text style={{ color: c.text }}>{b[lang]} · {t.chapter} {progress[b.code].chapter}/{chapters[b.code]}</Text>
            <View style={[styles.bar, { backgroundColor: c.card }]}>
              <View style={{ width: `${pct}%`, height: '100%', backgroundColor: c.tint, borderRadius: 3 }} />
            </View>
          </View>
        );
      })}
    </ScrollView>
  );
}

type C = (typeof Colors)['light'];
function Button({ c, label, onPress, primary }: { c: C; label: string; onPress: () => void; primary?: boolean }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button"
      style={({ pressed }) => [styles.button, { backgroundColor: primary ? c.tint : c.card, opacity: pressed ? 0.7 : 1 }]}>
      <Text style={{ color: primary ? '#fff' : c.text, fontWeight: '600', textAlign: 'center' }}>{label}</Text>
    </Pressable>
  );
}
function H({ c, children }: { c: C; children: string }) {
  return <Text style={[styles.h, { color: c.text }]} accessibilityRole="header">{children}</Text>;
}

const styles = StyleSheet.create({
  wrap: { padding: 16, gap: 12, maxWidth: 720, width: '100%', alignSelf: 'center' },
  h: { fontSize: 20, fontWeight: '700', marginTop: 12 },
  gap: { gap: 8 },
  row: { flexDirection: 'row', gap: 8 },
  button: { paddingVertical: 12, paddingHorizontal: 18, borderRadius: 10 },
  input: { fontSize: 16, padding: 12, borderRadius: 10 },
  bar: { height: 6, borderRadius: 3, overflow: 'hidden' },
});
