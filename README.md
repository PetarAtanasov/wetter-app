# 🇨🇭 Wetter Schweiz

Eine schlanke Wetter-App für die Schweiz: Städte und Bergorte auf einer interaktiven Landkarte, mit 5-Tage-Vorhersage, stündlicher Temperatur-Kurve und Favoriten. Dazu kommt ein **KI-Ski-Assistent**: Ein Agent vergleicht selbstständig Skigebiete und empfiehlt eines. Die App ist in Deutsch, Französisch und Italienisch verfügbar, lässt sich als App installieren und funktioniert auch offline.

**Live-Version:** https://petaratanasov.github.io/wetter-app/

---

## Funktionen

### Karte und Orte
- **Interaktive Schweiz-Karte** mit 12 Städten und ihrer aktuellen Temperatur
- **Berge-Ansicht** mit bekannten Bergorten (z. B. Zermatt, Jungfraujoch, Säntis), inklusive Schneehöhe und Neuschnee; die Temperatur gilt für die genaue Höhe des Ortes
- **Umschalter Städte / Berge**; jeder Ort hat eine eigene Adresse (z. B. `#bern`), daher funktionieren Links und die Zurück-Taste

### Wetter
- **Aktuelles Wetter:** Temperatur, gefühlte Temperatur, Wind, Luftfeuchtigkeit, Sonnenauf- und -untergang
- **5-Tage-Vorhersage** mit Temperatur-Balken; jeder Tag lässt sich anklicken
- **Temperatur-Kurve** über 24 Stunden mit wärmstem und kältestem Wert; für heute markiert ein Punkt die aktuelle Uhrzeit
- **Animierte Hintergründe** passend zum Wetter: Sonne, Wolken, Regen, Schnee, Nebel, Gewitter, Nacht

### Suche
- **Ortsvorschläge beim Tippen** mit Postleitzahl und Kanton (z. B. „Kais“ → *Kaisten · 5082 · Aargau*)
- **Suche per Postleitzahl** (z. B. „5082“)
- Bedienung mit Maus, Touch oder Tastatur (↑ ↓ Enter Esc)

### Favoriten
- **Stern-Knopf** neben dem Ortsnamen, um einen Ort als Favorit zu markieren
- **Favoriten-Leiste** mit aktueller Temperatur für den schnellen Wechsel
- Auch gesuchte Orte, die nicht auf der Karte stehen, können Favoriten werden
- Die Favoriten werden lokal im Browser gespeichert

### KI-Ski-Assistent 🎿
- **Chat** für Fragen wie *„Wo kann ich diesen Samstag nahe Zürich am besten Ski fahren?“*
- Ein **Agent** (Claude) entscheidet selbst, welche Tools er aufruft: Er sucht Skigebiete, holt Schnee- und Wetterdaten und vergleicht sie
- **Live-Anzeige der Agent-Schritte**, z. B. „Skigebiete suchen nahe Zürich“ → „Vergleichen: Hoch-Ybrig, Stoos, Flumserberg“; danach als „Benutzte Tools (2)“ aufklappbar
- Antwort mit **Favorit und 1–2 Alternativen** samt Gründen (Schnee, Wetter, Entfernung) und ehrlichem Hinweis auf Unsicherheiten
- **Gebietsnamen in der Antwort sind anklickbar** und zeigen den Ort auf der Karte
- Antwortet in der Sprache der App (DE/FR/IT), nur zu Ski- und Wetterthemen
- Klar als KI gekennzeichnet: „KI-Assistent – Angaben ohne Gewähr“

### Sprachen, App und Offline
- **Drei Sprachen:** Deutsch, Französisch, Italienisch; Ortsnamen und Datumsformate passen sich an
- **Installierbar** als App auf Handy und Computer (Progressive Web App)
- **Offline-Modus:** Ohne Internet zeigt die App die zuletzt geladenen Daten mit Hinweis „Offline · Stand 14:05“

### Qualität
- **Responsives Layout:** Handy (Karte oben, Details unten) und Laptop (Karte links, Details rechts)
- **Ohne Scrollen** auf den meisten Handys, Tablets und Laptops; das Layout springt beim Laden nicht
- **Barrierefreiheit:** Screenreader-Texte, sichtbarer Tastatur-Fokus, ausreichende Kontraste, Rücksicht auf „Weniger Bewegung“
- **Dark Mode** gemäss Systemeinstellung

---

## Technik

Das Frontend ist bewusst **ohne Framework** gebaut: reines HTML, CSS und JavaScript („Vanilla JS“), ohne Abhängigkeiten und ohne Build-Schritt. Nur der KI-Assistent hat ein kleines Backend: einen **Cloudflare Worker**.

| Datei | Aufgabe |
|---|---|
| `index.html` | Aufbau der Seite, Icons (SVG), Landkarte, Chat-Fenster |
| `style.css` | Gestaltung, Layout für Handy und Laptop, Wetter-Animationen |
| `orte.js` | Städte und Bergorte – eine gemeinsame Quelle für App **und** Worker |
| `app.js` | Logik: Daten laden, Karte, Suche, Favoriten, Sprachen, Chat |
| `sw.js` | Service Worker für den Offline-Modus |
| `datenschutz.html` | Datenschutzerklärung |
| `manifest.webmanifest` | Angaben zur Installation als App |
| `icons/`, `favicon.svg` | App-Icons |
| `worker/` | Backend des KI-Assistenten (Cloudflare Worker) |

### Architektur des KI-Assistenten

```mermaid
flowchart LR
    U([Nutzer]) --> F["Frontend<br/>GitHub Pages"]
    F -- "POST /chat<br/>(Frage, Sprache)" --> W["Cloudflare Worker<br/>CORS · Rate-Limit · Agent-Schleife"]
    W -. "Live-Schritte (Server-Sent Events)" .-> F
    W <-- "Messages API + Tools" --> C["Claude API<br/>claude-haiku-5-5"]
    W --> T1["list_resorts"]
    W --> T2["get_resort_forecast"]
    W --> T3["compare_resorts"]
    T1 --> G[("Open-Meteo<br/>Geocoding")]
    T2 --> M[("Open-Meteo<br/>Forecast")]
    T3 --> M
    W --- K[("Workers KV<br/>Zähler fürs Rate-Limit")]
```

**So arbeitet der Agent** (`worker/src/agent.js`):
1. Der Worker schickt Claude die Frage, das heutige Datum und die drei Tool-Beschreibungen.
2. Claude antwortet entweder mit der fertigen Antwort oder mit „Bitte führe Tool X aus“.
3. Der Worker führt die Tools aus (`worker/src/tools.js`), meldet jeden Schritt live an den Browser und schickt die Ergebnisse zurück an Claude.
4. Das wiederholt sich höchstens 5 Mal; in der letzten Runde muss Claude antworten.

| Tool | Was es tut |
|---|---|
| `list_resorts(near_city?, max_distance_km?)` | Skigebiete aus `orte.js`, optional nach Luftlinie zu einem Ort sortiert |
| `get_resort_forecast(resort_id, date)` | Schneehöhe, Neuschnee, Temperatur, Wind, Sonne, Niederschlag für ein Gebiet und einen Tag |
| `compare_resorts(resort_ids, date)` | 2–6 Gebiete am selben Tag als kompakte Tabelle |

### Sicherheit und Kosten
- Der **API-Schlüssel** liegt nur als Cloudflare-Secret vor, nie im Frontend oder im Repository.
- **CORS:** Nur `petaratanasov.github.io` (und `localhost:8080` zum Entwickeln) dürfen den Chat aufrufen.
- **Rate-Limit:** max. 20 Fragen pro Stunde und Person, max. 300 pro Tag insgesamt. Gezählt wird mit einem gehashten Fingerabdruck (SHA-256 mit geheimem Salz), nie mit der IP-Adresse.
- **Eingaben** werden streng geprüft (max. 500 Zeichen, max. 8 KB, nur bekannte Felder); auch jede Tool-Eingabe des Agents wird geprüft.
- **Kostenbremse:** kleines Modell (`claude-haiku-5-5`, `effort: low`), max. 5 Runden und 2000 Tokens pro Antwort. Zusätzlich empfohlen: ein Ausgabenlimit in der [Anthropic Console](https://console.anthropic.com/).
- **Sichere Anzeige:** Antworten werden nur als Text eingefügt (`textContent`), nie als HTML.
- Es werden **keine Fragen, Antworten oder IP-Adressen gespeichert** oder protokolliert.

### Datenquellen
- **[Open-Meteo](https://open-meteo.com/)**: kostenlos, kein API-Schlüssel nötig
  - *Geocoding API*: Ortsname oder Postleitzahl → Koordinaten
  - *Forecast API*: Koordinaten → aktuelles Wetter, Tages- und Stundenwerte
  - Alle Städte (bzw. alle Bergorte) werden mit **einer einzigen Anfrage** geladen
- **Umriss der Schweiz:** [Natural Earth](https://www.naturalearthdata.com/) (gemeinfrei)

---

## Lokal starten

Voraussetzung: [Node.js](https://nodejs.org/) (für einen kleinen lokalen Webserver).

```bash
npx --yes http-server@14.1.1 -p 8080 -c-1
```

Danach im Browser öffnen: http://localhost:8080

Man kann `index.html` auch direkt im Browser öffnen. Der Offline-Modus funktioniert dann aber nicht, weil Service Worker einen Webserver brauchen.

### Den KI-Assistenten lokal testen (ohne Kosten)

```bash
cd worker
npm install
npm run dev
```

Der Worker läuft dann auf http://localhost:8787 im **MOCK-Modus** (spielt einen Beispiel-Ablauf ab, ohne KI). Damit die lokale App ihn benutzt, in der Browser-Konsole auf http://localhost:8080 eingeben:

```js
localStorage.setItem("assistentUrl", "http://localhost:8787")
```

Tests ohne Browser:

```bash
node scripts/tools-test.mjs
```

prüft die drei Tools mit echten Open-Meteo-Daten.

```bash
node scripts/agent-test.mjs
```

prüft die Agent-Schleife mit einem nachgespielten Claude (ohne Kosten).

---

## KI-Assistent deployen (Cloudflare Workers)

Voraussetzung: ein kostenloses [Cloudflare-Konto](https://dash.cloudflare.com/) und ein API-Schlüssel aus der [Anthropic Console](https://console.anthropic.com/). Alle Befehle im Ordner `worker/`:

1. **Anmelden**
   ```bash
   npx wrangler login
   ```
2. **Speicher fürs Rate-Limit anlegen** und die angezeigte `id` in `wrangler.jsonc` bei `RATE_LIMIT` eintragen
   ```bash
   npx wrangler kv namespace create RATE_LIMIT
   ```
3. **Geheimnisse setzen** (werden verschlüsselt bei Cloudflare gespeichert, nie im Code)
   ```bash
   npx wrangler secret put ANTHROPIC_API_KEY
   ```
   ```bash
   npx wrangler secret put IP_SALZ
   ```
   Bei `IP_SALZ` eine lange, zufällige Zeichenfolge eingeben.
4. **Echten Modus einschalten:** in `wrangler.jsonc` `"MOCK": "0"` setzen
5. **Veröffentlichen**
   ```bash
   npx wrangler deploy
   ```
6. **Prüfen**, ob die Geheimnisse da sind (zeigt nur die Namen, nie die Werte)
   ```bash
   npx wrangler secret list
   ```
7. Die Worker-Adresse (z. B. `https://wetter-ski-assistent.<konto>.workers.dev`) in `app.js` bei `ASSISTENT_URL` eintragen und die App pushen. Erst dann erscheint der Chat-Knopf.

Ohne `ANTHROPIC_API_KEY` oder mit `"MOCK": "1"` antwortet der Worker nur mit dem Beispiel-Ablauf.

---

## Entwicklung mit Claude Code

Das Projekt entsteht als Lernprojekt mit [Claude Code](https://claude.com/claude-code). Im Ordner `.claude/` liegen:

| | Name | Aufgabe |
|---|---|---|
| Agent | `wetter-designer` | Gestaltung: Aussehen, Responsive Design, Barrierefreiheit |
| Agent | `wetter-builder` | Setzt neue Funktionen und Logik um |
| Agent | `wetter-reviewer` | Prüft den Code auf Fehler, Sicherheit und Verständlichkeit (nur lesend) |
| Skill | `/testen` | Testet die App automatisch im Browser: Funktionen, Fehlermeldungen, 8 Bildschirmgrössen |
| Skill | `/git-speichern` | Sicherheits-Check, Commit und Upload auf GitHub |

Veröffentlicht wird die App über **GitHub Pages**.

---

## Datenschutz

Die App speichert nur die gewählte Sprache und die Favoriten, und zwar lokal im Browser. Es gibt kein Konto, kein Tracking und keine Cookies. Für die Wetterdaten werden nur die Koordinaten der Orte an Open-Meteo gesendet, bei der Suche zusätzlich der eingegebene Ortsname.

Fragen an den KI-Assistenten gehen über den Cloudflare Worker an Anthropic (Claude), damit eine Antwort entsteht; gespeichert werden sie nicht. Details: [datenschutz.html](datenschutz.html).

---

*Wetterdaten: [Open-Meteo.com](https://open-meteo.com/) (CC BY 4.0)*
