# Supabase einrichten

Ohne Supabase läuft die App auch: Likes, Lesezeichen und Fortschritt bleiben dann nur auf dem Gerät.

1. Auf supabase.com ein neues Projekt anlegen (Region: Frankfurt `eu-central-1`, wegen DSGVO).
2. **SQL Editor** → Inhalt von `supabase/migrations/0001_init.sql` ausführen.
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

`scripts/import-vpl.mjs` wandelt eine eBible.org-VPL-Datei in `assets/bibles/<id>/` um und prüft dabei 73 Bücher, Lücken und Joh 3,16.
Danach die Übersetzung in `lib/bible.ts` (`TRANSLATIONS`) eintragen.

```bash
curl -LO https://ebible.org/Scriptures/eng-web-c_vpl.zip && unzip eng-web-c_vpl.zip -d /tmp/webc
node scripts/import-vpl.mjs webc /tmp/webc/eng-web-c_vpl.txt
```

Psalmen folgen der hebräischen Zählung (wie WEB und Einheitsübersetzung): Ps 23 = „Der Herr ist mein Hirte“.
Achtung: Allioli zählt nach der Vulgata (dort Ps 22). Wer sie importiert, muss die Psalmen umrechnen, sonst passen gespeicherte Verse nicht.

## Web auf GitHub Pages veröffentlichen

Adresse: https://baptistschopfhauser.github.io/Biblessed/ (Unterpfad in `app.json` → `experiments.baseUrl`).

1. GitHub → Repo → **Settings → Pages** → Source: **GitHub Actions**.
2. **Settings → Secrets and variables → Actions → Variables**: `EXPO_PUBLIC_SUPABASE_URL` und `EXPO_PUBLIC_SUPABASE_ANON_KEY` anlegen (Variablen, keine Secrets: beide stehen ohnehin im ausgelieferten JavaScript).
3. Jeder Push auf `main` baut und veröffentlicht automatisch (`.github/workflows/deploy-web.yml`). Manuell: Actions → „Deploy web to GitHub Pages“ → Run workflow.
4. Google Cloud → OAuth-Client → Authorized JavaScript origins: `https://baptistschopfhauser.github.io` (ohne Pfad).
5. Supabase → Authentication → URL Configuration: Site URL `https://baptistschopfhauser.github.io/Biblessed/`, Redirect URLs zusätzlich `http://localhost:8081/`.
