<div align="center">

<img src="assets/images/icon.png" width="112" alt="Biblessed Logo" />

# Biblessed

**Die katholische Bibel zum Scrollen. Vers für Vers, im Vollbild, kostenlos.**

Statt endlos durch Social Media zu wischen, wischst du durch die Heilige Schrift:
alle 73 Bücher inklusive der deuterokanonischen, auf Deutsch und Englisch.

[**→ App öffnen**](https://baptistschopfhauser.github.io/Biblessed/)

![PWA](https://img.shields.io/badge/PWA-installierbar-D9A84E?style=flat-square)
![Expo](https://img.shields.io/badge/Expo-SDK_58-0E1117?style=flat-square&logo=expo)
![Supabase](https://img.shields.io/badge/Supabase-Auth_%26_DB-3ECF8E?style=flat-square&logo=supabase&logoColor=white)
![Lizenz](https://img.shields.io/badge/Lizenz-MIT-A39B8C?style=flat-square)

<br />

<img src="docs/screenshots.png" alt="Lesen, Heute, Suche und Profil" />

</div>

---

## ✨ Funktionen

| | |
|---|---|
| 📖 **Vers für Vers lesen** | Ein Vers pro Bildschirm, nach oben wischen für den nächsten. Die App merkt sich, wo du warst. |
| ⛪ **Tagesevangelium** | Das Evangelium der heutigen Messe nach dem liturgischen Kalender, mit Lesejahr und liturgischer Farbe. |
| 😇 **Heilige des Tages** | Gedenktage, Feste und Hochfeste aus dem allgemeinen römischen Kalender. |
| 📅 **Lesepläne** | Bibel in einem Jahr, NT in 90 Tagen, Evangelien oder Psalmen in 30 Tagen, Tag für Tag abhaken. |
| ☀️ **Vers des Tages** | Jeden Tag ein ausgewählter Vers, auf Wunsch als Benachrichtigung um 8 Uhr. |
| 🔍 **Suche** | Nach Wörtern („Hirte“), Stellen („Joh 3,16“), Kapiteln („Psalm 23“) oder Büchern. |
| ❤️ **Speichern** | Verse liken und als Lesezeichen merken. |
| 🖼️ **Als Bild teilen** | Ein Vers wird zum schön gestalteten Bild für WhatsApp, Instagram & Co. |
| 📊 **Lesefortschritt** | Wie viel der ganzen Bibel du schon gelesen hast. |
| 🌍 **Deutsch & Englisch** | App-Sprache und Bibelübersetzung getrennt einstellbar. |
| 📱 **Als App installierbar** | Auf dem Home-Bildschirm wie eine echte App, funktioniert auch offline. |
| 🔐 **Ohne Pflicht-Login** | Sofort als Gast loslegen; später mit Google oder E-Mail sichern, ohne Daten zu verlieren. |
| 🌙 **Hell & dunkel** | Folgt der Einstellung deines Geräts. |

## 📲 Installieren

Öffne **https://baptistschopfhauser.github.io/Biblessed/** und:

- **Android (Chrome):** Menü ⋮ → **App installieren**
- **iPhone (Safari):** Teilen ⬆ → **Zum Home-Bildschirm**
- **Computer (Chrome/Edge):** Installieren-Symbol rechts in der Adressleiste

## 📜 Bibeltexte

Beide Übersetzungen sind gemeinfrei und enthalten den vollständigen katholischen Kanon.

| Sprache | Übersetzung | Quelle |
|---|---|---|
| 🇩🇪 Deutsch | **Allioli-Arndt** (1914) | Digitalisierung: Michael Ullinger und FJM ([vulgata.info](https://vulgata.info)), via [Zefania XML](https://sourceforge.net/projects/zefania-sharp/) |
| 🇬🇧 Englisch | **World English Bible, Catholic Edition** | [eBible.org](https://ebible.org) |

**Liturgischer Kalender:** Lektionar-Stellen nach den Tabellen von [Felix Just, S.J.](https://catholic-resources.org/Lectionary/), Heilige, Ränge und Farben aus [Liturgical Calendar API](https://github.com/Liturgical-Calendar/LiturgicalCalendarAPI) (Apache-2.0). Berechnet wird der Kalender, wie er in Deutschland gefeiert wird (Erscheinung am 6. 1., Christi Himmelfahrt und Fronleichnam am Donnerstag).

## 🛠️ Technik

- **[Expo](https://expo.dev) / React Native** mit Expo Router und TypeScript: eine Codebasis für Web, Android und iOS
- **[Supabase](https://supabase.com)**: Login (Gast, Google, Magic Link) und Datenbank mit Row Level Security
- **Bibeltexte als statische JSON-Dateien** pro Buch: schnell, offline-fähig, ohne Serverkosten
- **GitHub Pages + Actions**: automatisches Deployment bei jedem Merge, stündlicher Job für die Push-Benachrichtigungen

```
app/          Screens (Expo Router)
components/   Wiederverwendbare UI-Bausteine
lib/          Bibel, Suche, Liturgie, Lesepläne, Login, Push, Teilen
assets/bibles Bibeltexte (eine JSON-Datei pro Buch)
scripts/      Bibel-Import, Push-Versand, Checks
supabase/     Datenbank-Migrationen
```

## 🚀 Lokal starten

```bash
npm install
cp .env.example .env   # Supabase-URL und Publishable Key eintragen (optional)
npx expo start --web
```

Ohne `.env` läuft die App auch, dann bleiben Likes und Fortschritt nur auf dem Gerät.
Alles zu Supabase, GitHub Pages und Push: **[docs/SETUP.md](docs/SETUP.md)**

## 🗺️ Roadmap

- [x] Vers-für-Vers-Lesen, Suche, Speichern, Profil
- [x] Login mit Gast, Google und E-Mail
- [x] Installierbare Web-App mit Offline-Modus
- [x] Vers des Tages als Push-Benachrichtigung
- [x] Vers als Bild teilen
- [x] Tagesevangelium nach liturgischem Kalender
- [x] Lesepläne
- [x] Heilige des Tages
- [ ] Android-App im Play Store

Mehr dazu in **[docs/PLAN.md](docs/PLAN.md)**.

## 📄 Lizenz

Code: [MIT](LICENSE). Die Bibeltexte sind gemeinfrei (siehe oben).

<div align="center">
<sub>Mit ❤️ und 🙏 gemacht.</sub>
</div>
