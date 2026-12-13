# PartyQueue

Eine Party-Jukebox im Browser: Gäste wünschen sich Songs mit dem Smartphone, stimmen über Vorschläge ab und teilen Fotos. Die Wünsche laufen über das Spotify-Konto des Gastgebers, sortiert nach Tempo und Tonart, damit die Übergänge passen.

> **English:** PartyQueue is a self-hosted party jukebox built with Next.js. Guests request songs and vote from their phones, the app orders requests by tempo and Camelot key and feeds them into the host's Spotify player. It ships with a demo mode that needs no accounts or API keys (`npm run demo`). The UI is in German.

<!-- Live-Demo: https://… -->

| Jukebox | Wiedergabe | Fotowand |
| --- | --- | --- |
| ![Suche und Abstimmung](docs/screenshots/jukebox.png) | ![Aktueller Song und Warteschlange](docs/screenshots/queue.png) | ![Foto-Pinnwand](docs/screenshots/photos.png) |

**DJ-Pult** für den Gastgeber

![DJ-Pult](docs/screenshots/dj.png)

**Gasttisch**: ein Tablet für alle, die kein Handy zücken wollen

![Tablet-Ansicht](docs/screenshots/kiosk.png)

## Funktionen

- **Songwünsche** mit Suche; jeder Gast kann seine eigenen Wünsche wieder entfernen
- **Sortierung wie beim DJ**: ähnliches Tempo, passende Tonarten, kein Interpret zweimal hintereinander, lange wartende Wünsche rücken nach vorn
- **Abstimmungen** im 3-Minuten-Takt, mit Vorschlägen von Google Gemini und Last.fm (optional)
- **Foto-Pinnwand** für Bilder und kurze Videos
- **DJ-Pult**: Wiedergabe steuern, Must-Play-Liste, Rangliste der Wünsche
- **Tablet-Ansicht** mit Ruhebildschirm und **Aushang mit QR-Code** zum Ausdrucken
- **Demo-Modus** mit erfundenen Songs und simuliertem Player

## Demo starten

Voraussetzung ist Node.js 20.9 oder neuer.

```bash
npm install
npm run demo
```

Dann http://localhost:3000 öffnen. Der Gastgeber-Bereich ist in der Demo ohne Passwort erreichbar. Fotos werden nicht hochgeladen, sondern nur im eigenen Browser angezeigt, und alle 30 Minuten beginnt die Demo von vorn.

## Für die eigene Feier einrichten

Du brauchst:

- ein **Spotify-Premium**-Konto und eine App im [Spotify Developer Dashboard](https://developer.spotify.com/dashboard)
- ein Projekt bei [Supabase](https://supabase.com) (der kostenlose Tarif reicht)
- optional API-Keys für [Gemini](https://aistudio.google.com) und [Last.fm](https://www.last.fm/api)

Schritte:

1. In Supabase den SQL Editor öffnen und [`supabase/schema.sql`](supabase/schema.sql) ausführen.
2. Den Einrichtungsassistenten starten. Er fragt alle Werte ab, prüft die Verbindungen und schreibt `.env.local`:
   ```bash
   npm run setup
   ```
3. App starten:
   ```bash
   npm run dev
   ```
4. http://127.0.0.1:3000/admin öffnen, anmelden und **Mit Spotify verbinden** wählen.
5. Auf dem Gerät, das die Musik spielt, Spotify öffnen und einmal etwas abspielen. Die App steuert immer das gerade aktive Gerät.

Damit Gäste die App mit dem Handy erreichen, muss sie unter einer HTTPS-Adresse laufen, zum Beispiel bei [Render](https://render.com) als Web Service:

- Build: `npm ci --include=dev && npm run build`
- Start: `npm start`
- Umgebungsvariablen aus `.env.local` übernehmen und `APP_URL` auf die öffentliche Adresse setzen
- Dieselbe Adresse mit `/api/auth/callback/spotify` als Redirect URI bei Spotify eintragen

Die Datei [`render.yaml`](render.yaml) richtet dagegen nur die öffentliche Demo ein.

## Konfiguration

| Variable | Zweck |
| --- | --- |
| `DEMO_MODE` | `true` startet die Demo, alle anderen Werte sind dann optional |
| `APP_URL` | Öffentliche Adresse, für Spotify-Login und QR-Code |
| `ADMIN_PASSWORD` | Zugang zu `/dj` und `/admin` |
| `SESSION_SECRET` | Signiert die Anmeldung, mindestens 32 Zeichen |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Datenbank und Foto-Speicher |
| `SPOTIFY_CLIENT_ID`, `SPOTIFY_CLIENT_SECRET` | Spotify-App |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | Optional: Vorschläge sowie Tempo und Tonart |
| `LASTFM_API_KEY` | Optional: ähnliche Songs |
| `EVENT_NAME`, `TIMEZONE` | Name der Feier, Zeitzone |

## Aufbau

Next.js (App Router), React, TypeScript, Tailwind CSS, Supabase, Zod, Vitest.

```mermaid
flowchart LR
  subgraph Browser
    Guest[Gäste]
    Host[DJ-Pult / Admin]
  end
  subgraph Server[Next.js-Server]
    API[API-Routen] --> Services
    Scheduler --> Services
    Services --> Store[(Store)]
    Services --> Music[MusicProvider]
  end
  Guest -- HTTP --> API
  Host -- HTTP --> API
  API -- Server-Sent Events --> Guest
  Store --> Supabase
  Store --> Memory[Arbeitsspeicher / Demo]
  Music --> Spotify
  Music --> Player[Simulierter Player]
  Services --> AI[Gemini / Last.fm]
```

```
app/         Seiten und API-Routen
components/  Oberfläche
lib/         Typen und Hooks, die der Browser nutzt
server/      Logik, Datenzugriff, Musikdienst, Anmeldung
supabase/    Datenbankschema
tests/       Unit- und Service-Tests
```

### Entscheidungen

- **Server-Sent Events statt WebSockets.** Updates fließen nur vom Server zum Browser. Der Server meldet, *was* sich geändert hat, und der Client lädt neu. Fällt die Verbindung aus, fragt er alle paar Sekunden selbst nach. Ein eigener Server-Prozess ist dafür nicht nötig.
- **Austauschbare Datenquellen.** `Store` und `MusicProvider` sind Schnittstellen mit je zwei Implementierungen. Dadurch laufen Demo und Tests ohne Datenbank und ohne Spotify.
- **Nur ein Wunsch Vorlauf.** Spotify kann seine Warteschlange nicht umsortieren. Die App übergibt deshalb immer nur den nächsten Wunsch, damit spätere Wünsche noch einsortiert werden können.
- **Der Browser schickt nur die Track-ID.** Titel, Interpret und Cover holt der Server selbst.

### Sortierung

Jeder mögliche nächste Song bekommt eine Bewertung aus Tempoabstand (halbes und doppeltes Tempo zählen als nah) und Verträglichkeit der Tonarten auf dem [Camelot-Rad](https://mixedinkey.com/camelot-wheel/). Dazu kommen Abzüge für Tempobrüche und denselben Interpreten sowie ein Bonus für die Wartezeit. Die Details stehen in [`server/services/queue-sorting.ts`](server/services/queue-sorting.ts).

## Sicherheit

- Gastgeber-Bereich mit Passwort; die Anmeldung ist ein signiertes HttpOnly-Cookie
- Alle Eingaben werden mit Zod geprüft, fremde Origins abgewiesen
- Anfragelimits pro Browser und pro IP-Adresse
- Uploads werden am Dateiinhalt erkannt (nicht an der Endung) und in der Größe begrenzt
- Spotify-Verbindung nur für den Gastgeber und mit geprüftem `state`
- Keys bleiben auf dem Server; in der Datenbank ist Row Level Security ohne öffentliche Regeln aktiv

Bewusst einfach gehalten: Gäste brauchen kein Konto. Wer die Adresse kennt, kann Songs wünschen und Fotos hochladen. Hochgeladene Dateien liegen in einem öffentlichen Bucket und sind für jeden sichtbar, der ihre URL hat.

## Grenzen

- Spotify beschränkt Apps im Entwicklungsmodus stark: Der Gastgeber braucht Premium, und es können nur wenige Konten freigeschaltet werden. Für Gäste spielt das keine Rolle, sie melden sich nicht bei Spotify an.
- Tempo und Tonart schätzt ein Sprachmodell, weil Spotify diese Daten nicht mehr liefert. Ohne Gemini-Key wird nicht nach Tempo gemischt.
- Die App ist für **eine** Server-Instanz ausgelegt: Anfragelimits, Sperren und Live-Updates liegen im Arbeitsspeicher.
- Die Oberfläche gibt es nur auf Deutsch.

## Entwicklung

```bash
npm run check
```

führt Lint, Typprüfung, Tests und Produktions-Build aus, dasselbe wie die CI.

## Lizenz

[MIT](LICENSE)

Ausgenommen sind die Fotos und Cover der Demo in `public/demo/`. Sie stammen von Unsplash und stehen unter der [Unsplash-Lizenz](https://unsplash.com/license), die Quellen stehen in [`docs/image-sources.md`](docs/image-sources.md).
