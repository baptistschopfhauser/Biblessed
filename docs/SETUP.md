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
curl -LO https://ebible.org/Scriptures/engDRA_vpl.zip && unzip engDRA_vpl.zip -d /tmp/dra
node scripts/import-vpl.mjs dra /tmp/dra/engDRA_vpl.txt
```

Psalmen folgen der Vulgata-Zählung (wie Douay-Rheims und Allioli): Ps 22 = „Der Herr ist mein Hirte“.
