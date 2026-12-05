# Plan: Biblessed – katholische Bibel-Scroll-App

## Context
Ziel: eine eigene App nach dem Prinzip von „Scroll The Bible“ (Bibel Vers für Vers im Vollbild scrollen statt Doomscrolling), aber mit eigenem Namen und Design (kein 1:1-Klon wegen Recht und Apple-Richtlinie 4.3). Abheben wollen wir uns durch:
- katholische Bibel mit deuterokanonischen Büchern
- Deutsch und Englisch
- Web und Android statt nur iOS
- kein Tracking

Das Repo ist leer (README, LICENSE). Supabase ist noch nicht angelegt.

Entscheidungen des Users:
- Plattform: Web-App als installierbare PWA (Android und iPhone), Play Store später optional per Bubblewrap
- Sprachen: Deutsch (Hauptsprache) und Englisch
- Login: Gastmodus, Google, E-Mail-Magic-Link (kein Apple, solange es kein iOS gibt)
- KI-Studien: vorerst **nicht** (frühestens wenn die App fertig ist). Kommentare ebenfalls später.

## Stack
- **Expo (React Native) mit Expo Router und TypeScript**: Eine Codebasis für Web jetzt sowie Android/iOS später, ohne Neuschreiben.
- **Supabase**: Auth (anonym, Google, Magic Link) und Postgres mit RLS für Nutzerdaten.
- **Bibeltext als statische JSON-Dateien pro Buch** in der App (`assets/bibles/<übersetzung>/<buch>.json`). Läuft offline, ohne Serverkosten, auf Web und nativ gleich.
- Hosting Web: Expo-Web-Export (statisch), z. B. auf Vercel oder Netlify.

## Übersetzungen
- Englisch: **World English Bible, Catholic Edition** (gemeinfrei, modern, 73 Bücher). Deutsch: **Allioli-Arndt 1914** (gemeinfrei, via Zefania). Bibelsprache folgt der App-Sprache, im Profil einzeln wählbar.
- Später ggf. Einheitsübersetzung 2016 (Lizenz nötig).
- Parallel stellt der User Lizenzanfragen:
  - **Einheitsübersetzung 2016** bei der Katholischen Bibelanstalt Stuttgart
  - **RSV-2CE** bei Ignatius Press
- Übersetzungen sind reine Datendateien und lassen sich später einfach austauschen.
- Import-Skript `scripts/import-bible.mjs` (eBible-VPL und Zefania-XML) wandelt die Quellen ins einheitliche Format um.

## Phase 0 – Setup
1. `npx create-expo-app biblessed` mit Router-Template, Web-Target aktiv.
2. Supabase-Projekt anlegen (der User). Google-OAuth und Magic Link aktivieren, anonymes Login einschalten.
3. `.env` mit `EXPO_PUBLIC_SUPABASE_URL` und `EXPO_PUBLIC_SUPABASE_ANON_KEY`. Die `.env` wird nicht committet.
4. Bibeldaten importieren, Buchliste mit katholischem Kanon (73 Bücher) in `constants/books.ts`.

## Phase 1 – MVP (Web)
**Screens** (Expo Router, `app/`):
- `(tabs)/index.tsx` – **Feed**: Vollbild-Vertikal-Scroll mit Snap, ein Vers pro Seite. Startet bei der letzten Position. Aktionen: Like, Speichern, Teilen (Web Share API / Kopieren).
- `(tabs)/discover.tsx` – zufällige Verse, Endlos-Feed.
- `(tabs)/search.tsx` – Volltextsuche lokal über die JSON-Daten der aktiven Übersetzung.
- `(tabs)/saved.tsx` – gespeicherte und gelikte Verse.
- `(tabs)/profile.tsx` – Login/Konto, Sprache, Übersetzung, Dark Mode, Lesefortschritt pro Buch.
- `book/[book]/[chapter].tsx` – Sprung zu Buch/Kapitel (Buchauswahl).
- Vers des Tages oben im Feed (deterministisch aus dem Datum, ohne Server).

**UI-Sprache**: einfache `i18n`-Objekte `de`/`en` (eine Datei je Sprache, keine Library nötig).

**Auth-Flow**:
- Erster Start: `supabase.auth.signInAnonymously()`.
- Login über Google oder Magic Link verknüpft das Gastkonto per `linkIdentity` bzw. `updateUser({email})`. Likes und Fortschritt bleiben dabei erhalten.

**Supabase-Schema** (`supabase/migrations/0001_init.sql`), alle Tabellen mit RLS `user_id = auth.uid()`:
- `profiles` (id, language, translation, created_at)
- `verse_marks` (user_id, verse_ref, kind ∈ like|bookmark, created_at, PK user_id+verse_ref+kind)
- `reading_progress` (user_id, book, chapter, verse, updated_at, PK user_id+book)

`verse_ref` als String `"JHN.3.16"` (OSIS-Kürzel), unabhängig von der Übersetzung.

## Phase 2 – PWA statt APK (entschieden)
- Installierbar über den Browser („Zum Startbildschirm“), auf Android und iPhone: `public/manifest.json`, Icons, `public/index.html`.
- Offline: `public/sw.js` speichert App und gelesene Bücher. Zufallsverse aus noch nie geöffneten Büchern brauchen Netz.
- Updates gehen ohne Store-Review live (Push auf `main` → GitHub Pages).
- Später optional: dieselbe PWA per Bubblewrap (Trusted Web Activity) in den Play Store.

## Phase 3 – Ausbau (ohne KI)
- Deutsche Übersetzung (siehe Übersetzungen) und Übersetzung im Profil umschaltbar.
- ✅ Push „Vers des Tages“ (Web Push, stündlicher GitHub-Actions-Job, ab 8 Uhr Ortszeit).
- ✅ Teilen als Bild (1080×1080, Logo-Farben; Teilen-Menü auf dem Handy, Download am Computer).
- Als Nächstes: Tagesevangelium nach liturgischem Kalender, Lesepläne. Später: Heilige des Tages.
- Kommentare mit Melden/Blockieren.
- Zurückgestellt: KI-Studien (Deep Study, Ursprache) und Premium-Abo – erst wenn die App fertig ist.

## Kritische Dateien (neu)
- `app/(tabs)/*.tsx`, `app/_layout.tsx`
- `lib/supabase.ts` – Client und Auth-Helper
- `lib/bible.ts` – Bücher/Kapitel laden, Suche, Vers des Tages
- `constants/books.ts`, `i18n/de.ts`, `i18n/en.ts`
- `scripts/import-bible.mjs`
- `supabase/migrations/0001_init.sql`
- `docs/PLAN.md` – Kopie dieses Plans im Repo

## Verifikation
- `npx expo start --web`: Feed scrollt, Snap pro Vers, Buchsprung, Suche liefert Treffer, Sprache und Übersetzung umschaltbar.
- Playwright-Skript: Seite öffnen, 3× scrollen, Like klicken, neu laden → Like bleibt (Supabase).
- Auth: als Gast liken → Magic Link einloggen → Like ist noch da.
- RLS-Test: SQL mit zwei Usern, User B sieht die Marks von User A nicht.
- Kleiner Self-Check im Import-Skript: 73 Bücher, Joh 3,16 vorhanden, keine leeren Verse.

## Offene Punkte / Risiken
- Lizenzen für EÜ 2016 und RSV-2CE: Preis und Zusage unklar. Bis dahin altertümliche, gemeinfreie Texte.
- Allioli-Digitalisierung (Ullinger/FJM) trägt keine ausdrückliche Lizenz; Text gemeinfrei, Quelle wird in der App genannt. Eine kurze Nachricht an den Digitalisierer wäre höflich.
