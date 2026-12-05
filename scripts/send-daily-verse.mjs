// Sends the verse of the day as a web push to every subscription whose local time is 8:00 or later
// and that has not received today's verse yet. Runs hourly in GitHub Actions (.github/workflows/daily-verse.yml).
// Env: EXPO_PUBLIC_SUPABASE_URL, SUPABASE_SECRET_KEY, EXPO_PUBLIC_VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY.
// `node scripts/send-daily-verse.mjs --self-test` checks the date logic without sending anything.
import fs from 'node:fs';
import webpush from 'web-push';

const DAILY = JSON.parse(fs.readFileSync('constants/daily.json', 'utf8'));
const SEND_FROM_HOUR = 8;

// Local calendar date and hour in the subscriber's time zone.
function localNow(tz, now = new Date()) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' })
      .formatToParts(now)
      .map((x) => [x.type, x.value])
  );
  return { date: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour) };
}

// Same pick as verseOfTheDayRef() in lib/bible.ts, for the subscriber's local date.
const verseRefFor = (date) => DAILY[Math.floor(Date.parse(`${date}T00:00:00Z`) / 86400000) % DAILY.length];

const BOOK_NAMES = Object.fromEntries(
  [...fs.readFileSync('constants/books.ts', 'utf8').matchAll(/code: '(\w+)', de: '([^']+)', en: '([^']+)'/g)].map(([, c, de, en]) => [c, { de, en }])
);
function verseText(translation, ref) {
  const [book, c, v] = ref.split('.');
  const text = JSON.parse(fs.readFileSync(`assets/bibles/${translation}/${book}.json`, 'utf8'))[c - 1]?.[v - 1];
  if (!text) throw new Error(`${translation} has no ${ref}`);
  return text;
}
const label = (ref, lang) => {
  const [book, c, v] = ref.split('.');
  return lang === 'de' ? `${BOOK_NAMES[book].de} ${c},${v}` : `${BOOK_NAMES[book].en} ${c}:${v}`;
};

if (process.argv.includes('--self-test')) {
  const assert = (c, m) => { if (!c) throw new Error('self-test failed: ' + m); };
  const t = new Date('2026-12-04T06:30:00Z');
  assert(localNow('Europe/Berlin', t).hour === 7 && localNow('Europe/Berlin', t).date === '2026-12-04', 'Berlin time');
  assert(localNow('America/New_York', t).date === '2026-12-04' && localNow('America/New_York', t).hour === 1, 'New York time');
  assert(localNow('Pacific/Auckland', t).date === '2026-12-04' && localNow('Pacific/Auckland', t).hour === 19, 'Auckland time');
  // Must match the app: the app computes the same index from the device's local date.
  const appIndex = (d) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000) % DAILY.length;
  assert(verseRefFor('2026-12-04') === DAILY[appIndex(new Date(2026, 11, 4))], 'same verse as the app');
  for (const ref of DAILY) for (const tr of ['allioli', 'webc']) verseText(tr, ref);
  assert(label('JOH.3.16', 'de') === 'Johannes 3,16' && label('JOH.3.16', 'en') === 'John 3:16', 'labels');
  console.log('self-test ok');
  process.exit(0);
}

const { EXPO_PUBLIC_SUPABASE_URL: url, SUPABASE_SECRET_KEY: key, EXPO_PUBLIC_VAPID_PUBLIC_KEY: vapidPublic, VAPID_PRIVATE_KEY: vapidPrivate } = process.env;
if (!url || !key || !vapidPublic || !vapidPrivate) throw new Error('missing env: EXPO_PUBLIC_SUPABASE_URL, SUPABASE_SECRET_KEY, EXPO_PUBLIC_VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY');
webpush.setVapidDetails('https://baptistschopfhauser.github.io/Biblessed/', vapidPublic, vapidPrivate);

const rest = (path, init = {}) =>
  fetch(`${url}/rest/v1/${path}`, { ...init, headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', ...init.headers } })
    .then(async (r) => {
      if (!r.ok) throw new Error(`${init.method ?? 'GET'} ${path}: ${r.status} ${await r.text()}`);
      return r.status === 204 ? null : r.json();
    });

// shortcut: loads all subscriptions at once; page with &limit/&offset once there are tens of thousands.
const subs = await rest('push_subscriptions?select=endpoint,subscription,lang,translation,tz,last_sent_on');
let sent = 0, gone = 0, failed = 0;
for (const s of subs) {
  let now;
  try {
    now = localNow(s.tz);
  } catch {
    now = localNow('Europe/Berlin'); // unknown time zone name from an old browser
  }
  if (now.hour < SEND_FROM_HOUR || s.last_sent_on === now.date) continue;
  const ref = verseRefFor(now.date);
  const payload = JSON.stringify({
    title: s.lang === 'de' ? `Vers des Tages · ${label(ref, 'de')}` : `Verse of the Day · ${label(ref, 'en')}`,
    body: verseText(s.translation, ref),
    url: `passage?ref=${ref}`,
  });
  const where = `push_subscriptions?endpoint=eq.${encodeURIComponent(s.endpoint)}`;
  try {
    await webpush.sendNotification(s.subscription, payload, { TTL: 6 * 3600 });
    await rest(where, { method: 'PATCH', body: JSON.stringify({ last_sent_on: now.date }) });
    sent++;
  } catch (e) {
    // 404/410: the browser dropped the subscription (uninstalled, permission revoked) – remove it.
    if (e.statusCode === 404 || e.statusCode === 410) await rest(where, { method: 'DELETE' }), gone++;
    else failed++, console.error('push failed', e.statusCode ?? '', e.body ?? e.message);
  }
}
console.log(`subscriptions: ${subs.length}, sent: ${sent}, removed: ${gone}, failed: ${failed}`);
if (failed) process.exitCode = 1;
