# Supabase einrichten

Ohne Supabase läuft die App auch: Likes, Lesezeichen und Fortschritt bleiben dann nur auf dem Gerät.

1. Auf supabase.com ein neues Projekt anlegen (Region: Frankfurt `eu-central-1`, wegen DSGVO).
2. **SQL Editor** → Inhalt von `supabase/migrations/0001_init.sql` ausführen.
   Danach ebenso `0003_reading_plans.sql` (Lesepläne) und `0004_read_chapters.sql` (gelesene Kapitel).
3. **Authentication → Sign In / Providers**
   - **Allow anonymous sign-ins** einschalten (Gastmodus).
   - **Email** ist an; Magic Link funktioniert ohne Passwort.
   - **Google** einschalten: Client-ID und Secret aus der Google Cloud Console (OAuth-Client „Web“).
     Als autorisierte Redirect-URI dort `https://<projekt>.supabase.co/auth/v1/callback` eintragen.
   - **Allow manual linking** einschalten. Nötig, damit ein Gastkonto mit Google verknüpft wird statt ein neues Konto anzulegen.
4. **Authentication → URL Configuration**
   - Site URL: die spätere Web-Adresse (z. B. `https://biblessed.app`).
   - Redirect URLs: zusätzlich `http://localhost:8081` für die Entwicklung.
5. Gegen Missbrauch der anonymen Logins: **Authentication → Attack Protection** → CAPTCHA (Turnstile) aktivieren, bevor die App öffentlich ist.
6. `.env.example` nach `.env` kopieren und URL plus Anon/Publishable Key eintragen (Project Settings → API). Die `.env` nie committen.

## Starten

```bash
npm install
npm run web          # Entwicklung im Browser
npx expo export -p web   # statischer Build in dist/ (z. B. für Vercel/Netlify, SPA-Fallback auf index.html)
```

## Bibeltexte

`scripts/import-bible.mjs` wandelt eine Quelldatei in `assets/bibles/<id>/` um und prüft dabei 73 Bücher, fehlende Kapitel und Joh 3,16.
Danach die Übersetzung in `lib/bible.ts` (`TRANSLATIONS`) eintragen.

```bash
# Englisch: World English Bible, Catholic Edition (eBible.org, VPL)
curl -LO https://ebible.org/Scriptures/eng-web-c_vpl.zip && unzip eng-web-c_vpl.zip -d /tmp/webc
node scripts/import-bible.mjs webc /tmp/webc/eng-web-c_vpl.txt

# Deutsch: Allioli-Arndt 1914 (Zefania XML, sourceforge.net/projects/zefania-sharp → Bibles/GER/Allioli-Vulgata,
# Datei SF_2020-02-04_DEU_ALLIOLI_ARNDT_1914_NUR_BIBELTEXT_ALTE_PSALMENNR_DEUTSCH.zip)
node scripts/import-bible.mjs allioli /tmp/allioli/SF_2020-02-04_DEU_ALLIOLI_ARNDT_1914_NUR_BIBELTEXT_ALTE_PSALMENNR_DEUTSCH.xml \
  --vulgate-psalms --check "so sehr hat Gott die Welt geliebt"
```

Psalmen folgen überall der hebräischen Zählung (wie WEB und Einheitsübersetzung): Ps 23 = „Der Herr ist mein Hirte“.
`--vulgate-psalms` rechnet Quellen mit Vulgata-Zählung (Allioli) um. Verse, die eine Übersetzung auslässt, werden übersprungen.

## Web auf GitHub Pages veröffentlichen

Adresse: https://baptistschopfhauser.github.io/Biblessed/ (Unterpfad in `app.json` → `experiments.baseUrl`).

1. GitHub → Repo → **Settings → Pages** → Source: **GitHub Actions**.
2. **Settings → Secrets and variables → Actions → Variables**: `EXPO_PUBLIC_SUPABASE_URL` und `EXPO_PUBLIC_SUPABASE_ANON_KEY` anlegen (Variablen, keine Secrets: beide stehen ohnehin im ausgelieferten JavaScript).
3. Jeder Push auf `main` baut und veröffentlicht automatisch (`.github/workflows/deploy-web.yml`). Manuell: Actions → „Deploy web to GitHub Pages“ → Run workflow.
4. Google Cloud → OAuth-Client → Authorized JavaScript origins: `https://baptistschopfhauser.github.io` (ohne Pfad).
5. Supabase → Authentication → URL Configuration: Site URL `https://baptistschopfhauser.github.io/Biblessed/`, Redirect URLs zusätzlich `http://localhost:8081/`.

## Vers des Tages als Push

Ablauf: Nutzer schaltet im Profil die Benachrichtigung ein → Abo landet in `push_subscriptions`.
`.github/workflows/daily-verse.yml` läuft stündlich und schickt jedem Abo ab 8 Uhr Ortszeit einmal pro Tag den Vers (`scripts/send-daily-verse.mjs`).
Android: in Chrome auch ohne Installation. iPhone: nur wenn Biblessed zum Home-Bildschirm hinzugefügt wurde (iOS 16.4+).

Einmalig einrichten:
1. Supabase → SQL Editor: `supabase/migrations/0002_push.sql` ausführen.
2. GitHub → Settings → Secrets and variables → Actions
   - **Variables:** `EXPO_PUBLIC_VAPID_PUBLIC_KEY` = öffentlicher VAPID-Schlüssel (darf öffentlich sein).
   - **Secrets:** `VAPID_PRIVATE_KEY` = privater VAPID-Schlüssel; `SUPABASE_SECRET_KEY` = Supabase Secret key (`sb_secret_…`).
3. Neues Schlüsselpaar erzeugen (falls nötig): `npx web-push generate-vapid-keys`. Danach müssen alle Nutzer die Benachrichtigung neu aktivieren.

Testen: Actions → „Daily verse push“ → Run workflow. Lokal: `node scripts/send-daily-verse.mjs --self-test`.
