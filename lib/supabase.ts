import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

// Null when no Supabase project is configured yet: the app then keeps marks and progress on the device only.
export const supabase = url && key
  ? createClient(url, key, {
      auth: { storage: AsyncStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: Platform.OS === 'web' },
    })
  : null;

// Every visitor gets an anonymous account, so likes and progress work before signing up.
export async function ensureSession() {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  if (data.session) return data.session.user;
  const { data: anon, error } = await supabase.auth.signInAnonymously();
  if (error) throw error;
  return anon.user;
}

// Back to the profile after login, including the GitHub Pages sub-path (/Biblessed).
// Supabase only honours it if it matches a Redirect URL (…/Biblessed/**); otherwise it falls back to the Site URL.
const redirectTo = Platform.OS === 'web' ? `${globalThis.location?.origin}${process.env.EXPO_BASE_URL ?? ''}/profile` : undefined;

// A failed OAuth login comes back as ?error_description=… or #error_description=… in the redirect URL.
export function loginErrorFromUrl() {
  if (Platform.OS !== 'web') return;
  const { search, hash } = globalThis.location;
  return new URLSearchParams(search).get('error_description') ?? new URLSearchParams(hash.slice(1)).get('error_description') ?? undefined;
}

// Guest → permanent account keeps the same user id, so nothing is lost.
// shortcut: Google login only redirects on web; native needs expo-web-browser + deep link (Phase 2 Android).
export async function signInWithGoogle(isAnonymous: boolean) {
  if (!supabase) return;
  const { error } = isAnonymous
    ? await supabase.auth.linkIdentity({ provider: 'google', options: { redirectTo } })
    : await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo } });
  if (error) throw error;
}

export async function signInWithEmail(email: string, isAnonymous: boolean) {
  if (!supabase) return;
  const { error } = isAnonymous
    ? await supabase.auth.updateUser({ email }, { emailRedirectTo: redirectTo })
    : await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: redirectTo } });
  if (error) throw error;
}
