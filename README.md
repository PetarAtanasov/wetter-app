# 🇨🇭 Wetter Schweiz

Eine schlanke Wetter-App für die Schweiz: Städte und Bergorte auf einer interaktiven Landkarte, mit 5-Tage-Vorhersage, stündlicher Temperatur-Kurve und Favoriten. Die App ist in Deutsch, Französisch und Italienisch verfügbar, lässt sich als App installieren und funktioniert auch offline.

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

Die App ist bewusst **ohne Framework** gebaut: reines HTML, CSS und JavaScript („Vanilla JS“). Es gibt keine Abhängigkeiten und keinen Build-Schritt.

| Datei | Aufgabe |
|---|---|
| `index.html` | Aufbau der Seite, Icons (SVG), Landkarte |
| `style.css` | Gestaltung, Layout für Handy und Laptop, Wetter-Animationen |
| `app.js` | Logik: Daten laden, Karte, Suche, Favoriten, Sprachen |
| `sw.js` | Service Worker für den Offline-Modus |
| `manifest.webmanifest` | Angaben zur Installation als App |
| `icons/`, `favicon.svg` | App-Icons |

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

---

*Wetterdaten: [Open-Meteo.com](https://open-meteo.com/) (CC BY 4.0)*
