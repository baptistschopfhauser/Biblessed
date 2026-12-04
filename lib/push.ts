import { Platform } from 'react-native';

import type { TranslationId } from '@/lib/bible';
import type { Lang } from '@/lib/i18n';
import { supabase } from '@/lib/supabase';

// Daily verse as web push. The sender is scripts/send-daily-verse.mjs; the service worker (public/sw.js) shows it.
const vapidKey = process.env.EXPO_PUBLIC_VAPID_PUBLIC_KEY;

export type PushState = 'unsupported' | 'ios-install' | 'denied' | 'off' | 'on';

export async function pushState(): Promise<PushState> {
  if (Platform.OS !== 'web' || !supabase || !vapidKey) return 'unsupported';
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
    // iPhone/iPad only offer push to web apps added to the home screen.
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    return ios && !matchMedia('(display-mode: standalone)').matches ? 'ios-install' : 'unsupported';
  }
  if (Notification.permission === 'denied') return 'denied';
  const reg = await navigator.serviceWorker.ready;
  return (await reg.pushManager.getSubscription()) ? 'on' : 'off';
}

const fields = (lang: Lang, translation: TranslationId) => ({
  lang,
  translation,
  tz: Intl.DateTimeFormat().resolvedOptions().timeZone,
});

export async function enablePush(userId: string, lang: Lang, translation: TranslationId): Promise<PushState> {
  if ((await Notification.requestPermission()) !== 'granted') return 'denied';
  const reg = await navigator.serviceWorker.ready;
  // A fresh subscription gets a new endpoint, so it never collides with a row owned by an earlier (guest) account.
  await (await reg.pushManager.getSubscription())?.unsubscribe();
  const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: base64UrlToBytes(vapidKey!) });
  const { error } = await supabase!
    .from('push_subscriptions')
    .insert({ endpoint: sub.endpoint, user_id: userId, subscription: sub.toJSON(), ...fields(lang, translation) });
  if (error) {
    await sub.unsubscribe();
    throw error;
  }
  return 'on';
}

export async function disablePush(): Promise<PushState> {
  const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
  if (sub) {
    const { error } = await supabase!.from('push_subscriptions').delete().eq('endpoint', sub.endpoint);
    if (error) throw error; // keep the browser subscription so the row is not orphaned
    await sub.unsubscribe();
  }
  return 'off';
}

// Keep language/translation/time zone of the notification in step with the app settings.
export async function syncPush(lang: Lang, translation: TranslationId) {
  const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
  if (sub) await supabase!.from('push_subscriptions').update(fields(lang, translation)).eq('endpoint', sub.endpoint);
}

function base64UrlToBytes(s: string) {
  const bin = atob((s + '='.repeat((4 - (s.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}
