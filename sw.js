// ===================================================
// Wetter Schweiz – Service Worker (macht die App offline nutzbar)
// Er sitzt zwischen der Seite und dem Internet und kann Antworten speichern.
// Alle Pfade sind relativ ("./"): so klappt es auch unter
// https://petaratanasov.github.io/wetter-app/
// ===================================================

// 1) Version
// HTML, CSS und JS holt der Service Worker immer zuerst frisch vom Server
// (siehe Abschnitt 5). Ein Push kommt also beim nächsten Öffnen an.
// Die Version hochzählen (wetter-v2 -> wetter-v3) musst du nur, wenn
// - du hier in DATEIEN eine Datei hinzufügst, umbenennst oder löschst,
// - du ein Icon, das Manifest oder favicon.svg änderst, oder
// - du sicher alles frisch laden willst.
// Beim Hochzählen wird der alte Speicher dieser App automatisch gelöscht.
const VERSION = "wetter-v4";        // v4: neue Datei datenschutz.html
const HUELLE = `${VERSION}-huelle`;  // App-Hülle: HTML, CSS, JS, Icons
// v2: die Anfragen haben jetzt auch "hourly" (Temperatur-Kurve). Die alten
// Antworten passen nicht mehr und werden so beim Aktivieren gelöscht.
const DATEN = "wetter-daten-v2";     // Wetterdaten von Open-Meteo
const MAX_EINZEL = 10;               // so viele gesuchte Einzel-Orte höchstens merken
const WARTEN_HUELLE = 3000;          // ms: so lange auf HTML/CSS/JS warten, dann Speicher
const WARTEN_DATEN = 5000;           // ms: so lange auf Open-Meteo warten, dann Speicher

// Die App-Hülle: diese Dateien braucht die App zum Starten
const DATEIEN = [
  "./",
  "./index.html",
  "./style.css",
  "./orte.js",
  "./app.js",
  "./datenschutz.html",
  "./manifest.webmanifest",
  "./favicon.svg",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./icons/apple-touch-icon.png",
];

// Diese Dateien gehören zusammen (gleiche Version): immer zuerst frisch holen
const KERN = ["./", "./index.html", "./style.css", "./orte.js", "./app.js", "./datenschutz.html"]
  .map((datei) => new URL(datei, self.location).href);

// 2) install: die App-Hülle einmal komplett speichern
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(HUELLE)
      // cache: "reload" = am Browser-Cache vorbei, direkt vom Server
      .then((cache) => cache.addAll(DATEIEN.map((datei) => new Request(datei, { cache: "reload" }))))
      // Neue Version sofort aktiv werden lassen
      .then(() => self.skipWaiting())
  );
});

// 3) activate: alte Speicher DIESER App löschen.
// Wichtig: Der Speicher gehört der ganzen Adresse petaratanasov.github.io,
// also auch anderen Projekten dort. Darum nur Namen mit "wetter-" anfassen.
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((namen) => Promise.all(
        namen
          .filter((name) => name.startsWith("wetter-") && name !== HUELLE && name !== DATEN)
          .map((name) => caches.delete(name))
      ))
      // Auch schon offene Seiten übernehmen
      .then(() => self.clients.claim())
  );
});

// 4) Kleine Helfer
// Speichern darf nie die gute Antwort kaputt machen (z.B. Speicher voll)
async function speichere(cache, schluessel, antwort) {
  try {
    await cache.put(schluessel, antwort);
  } catch (fehler) {
    // nicht schlimm: dann eben ohne Kopie
  }
}

// Kopie einer gespeicherten Antwort mit Kennzeichen "X-Aus-Cache: ja".
// So weiß app.js, dass die Daten aus dem Speicher kommen ("Offline · Stand 14:05").
async function markiert(gespeichert) {
  const kopf = new Headers(gespeichert.headers);
  kopf.set("X-Aus-Cache", "ja");
  return new Response(await gespeichert.blob(), {
    status: gespeichert.status,
    statusText: gespeichert.statusText,
    headers: kopf,
  });
}

// 5) HTML, CSS, JS: "network-first" (zuerst das Netz, max. 3 Sekunden)
// So passen index.html, app.js und style.css nach einem Push immer zusammen.
// Offline oder zu langsam: die gespeicherte Version.
async function kernDatei(anfrage) {
  const cache = await caches.open(HUELLE);
  // Seitenaufruf der App (".../wetter-app/", ".../index.html", auch mit #bern): die Startseite.
  // Andere Seiten (z.B. datenschutz.html) unter ihrer eigenen Adresse speichern,
  // sonst würde offline statt der App die Datenschutzseite erscheinen.
  const pfad = new URL(anfrage.url).pathname;
  const istStartseite = pfad.endsWith("/") || pfad.endsWith("/index.html");
  const schluessel = anfrage.mode === "navigate" && istStartseite ? "./" : new URL(anfrage.url).origin + pfad;
  try {
    // "no-cache": beim Server nachfragen, ob es etwas Neues gibt
    const antwort = await fetch(anfrage.url, { cache: "no-cache", signal: AbortSignal.timeout(WARTEN_HUELLE) });
    if (antwort.ok && !antwort.redirected) {
      await speichere(cache, schluessel, antwort.clone());
      return antwort;
    }
    const gespeichert = await cache.match(schluessel, { ignoreSearch: true });
    return gespeichert || antwort;
  } catch (fehler) {
    const gespeichert = await cache.match(schluessel, { ignoreSearch: true });
    return gespeichert || Response.error();
  }
}

// 6) Icons, Manifest, Favicon: "stale-while-revalidate"
// Sofort die gespeicherte Datei liefern und im Hintergrund die neue holen.
async function nebenDatei(event) {
  const anfrage = event.request;
  const cache = await caches.open(HUELLE);
  const gespeichert = await cache.match(anfrage, { ignoreSearch: true });
  const frisch = fetch(anfrage.url, { cache: "no-cache" })
    .then(async (antwort) => {
      if (antwort.ok && !antwort.redirected) {
        await speichere(cache, anfrage, antwort.clone());
      }
      return antwort;
    })
    .catch(() => null); // offline: nicht schlimm

  if (gespeichert) {
    event.waitUntil(frisch); // im Hintergrund fertig speichern
    return gespeichert;
  }
  return (await frisch) || Response.error();
}

// 7) Wetterdaten (api.open-meteo.com): "network-first" mit 5 Sekunden Geduld
// Klappt es, eine Kopie speichern. Klappt es nicht (offline, zu langsam,
// Server-Fehler wie 429 oder 503), die gespeicherte Antwort liefern.
async function wetterDaten(anfrage) {
  const cache = await caches.open(DATEN);
  let antwort = null;
  try {
    antwort = await fetch(anfrage, { signal: AbortSignal.timeout(WARTEN_DATEN) });
  } catch (fehler) {
    antwort = null; // keine Verbindung oder Zeit abgelaufen
  }

  if (antwort && antwort.ok) {
    await speichere(cache, anfrage, antwort.clone());
    await raeumeAuf(cache);
    return antwort;
  }

  const gespeichert = await cache.match(anfrage);
  if (gespeichert) return markiert(gespeichert);
  // Nichts gespeichert: die Seite zeigt ihre Fehlermeldung
  return antwort || Response.error();
}

// Einzel-Ort (aus der Suche) = nur EINE Breite in der Adresse.
// Die zwei Gruppen-Anfragen (Städte, Berge) haben viele Breiten mit Komma.
function istEinzelOrt(url) {
  const breite = new URL(url).searchParams.get("latitude") || "";
  return !breite.includes(",");
}

// Nicht unendlich viel speichern: nur die Einzel-Orte begrenzen,
// die Städte und Berge werden nie verdrängt.
async function raeumeAuf(cache) {
  try {
    const einzel = (await cache.keys()).filter((anfrage) => istEinzelOrt(anfrage.url));
    // Die ältesten zuerst löschen
    for (let i = 0; i < einzel.length - MAX_EINZEL; i++) {
      await cache.delete(einzel[i]);
    }
  } catch (fehler) {
    // Aufräumen ist nicht wichtig genug für einen Fehler
  }
}

// 8) Jede Anfrage der Seite kommt hier vorbei
self.addEventListener("fetch", (event) => {
  const anfrage = event.request;
  if (anfrage.method !== "GET") return; // nur Lesen wird gespeichert
  const adresse = new URL(anfrage.url);

  if (adresse.origin === self.location.origin) {
    // Dateien der App selbst
    const ohneSuche = adresse.origin + adresse.pathname;
    if (anfrage.mode === "navigate" || KERN.includes(ohneSuche)) {
      event.respondWith(kernDatei(anfrage));
    } else {
      event.respondWith(nebenDatei(event));
    }
  } else if (adresse.hostname === "api.open-meteo.com") {
    // Wetterdaten
    event.respondWith(wetterDaten(anfrage));
  }
  // Alles andere (z.B. die Ortssuche) geht ganz normal ins Internet
  // und wird nicht gespeichert.
});
