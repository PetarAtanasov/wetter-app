// ===================================================
// Ski-Assistent – die drei Tools, die der Agent selbst aufrufen kann
//   1. list_resorts        – Skigebiete (optional nahe einer Stadt)
//   2. get_resort_forecast – Wetter und Schnee für EIN Gebiet an EINEM Tag
//   3. compare_resorts     – mehrere Gebiete am selben Tag als Tabelle
// Die Daten kommen von Open-Meteo (kostenlos, kein Schlüssel nötig).
// Wichtig: Alles, was der Agent schickt, ist "fremde Eingabe" und wird geprüft.
// ===================================================

// Die Orte der App (eine gemeinsame Quelle). orte.js legt globalThis.WETTER_ORTE an.
import "../../orte.js";

// Nur Orte mit ski: true sind Skigebiete
const SKIGEBIETE = globalThis.WETTER_ORTE.BERGE.filter((ort) => ort.ski);
const ZEITZONE = "Europe/Zurich";
const MAX_TAGE_VORAUS = 15;      // Open-Meteo rechnet bis 16 Tage voraus
const UNSICHER_AB_TAGEN = 7;     // ab hier ist eine Vorhersage nur noch grob
const MAX_VERGLEICH = 6;         // höchstens so viele Gebiete auf einmal
const WARTEN_MS = 8000;          // so lange warten wir höchstens auf Open-Meteo

// 1) Die Beschreibung der Tools für Claude (JSON-Schema).
// Die Beschreibungen sind auf Englisch: das Modell versteht sie so am genauesten.
// "strict: true" = Claude muss genau dieses Schema einhalten. Das geht nur, wenn
// alle Felder Pflicht sind. list_resorts hat freiwillige Felder, darum dort ohne strict
// (wir prüfen die Eingabe sowieso selbst).
export const TOOL_DEFINITIONEN = [
  {
    name: "list_resorts",
    description:
      "List the Swiss ski resorts this app knows. Optionally sort them by straight-line distance "
      + "from a Swiss city or village. Returns id, name, elevation (m) and, if a city was given, "
      + "distance_km (straight line, NOT driving time).",
    input_schema: {
      type: "object",
      properties: {
        near_city: { type: "string", description: "Swiss city or village, e.g. 'Zürich' or 'Bern'." },
        max_distance_km: { type: "number", description: "Only resorts within this straight-line distance (10-400)." },
      },
      additionalProperties: false,
    },
  },
  {
    name: "get_resort_forecast",
    description:
      "Weather and snow forecast for ONE ski resort on ONE day: snow depth, new snow, temperature, "
      + "wind, sunshine, cloud cover, precipitation. Dates from today up to 15 days ahead.",
    strict: true,
    input_schema: {
      type: "object",
      properties: {
        resort_id: { type: "string", description: "Resort id from list_resorts, e.g. 'berg-laax'." },
        date: { type: "string", description: "Day in format YYYY-MM-DD." },
      },
      required: ["resort_id", "date"],
      additionalProperties: false,
    },
  },
  {
    name: "compare_resorts",
    description:
      "Compare 2 to 6 ski resorts on the same day. Returns a compact table "
      + "(snow depth, new snow, temperature, wind, sunshine, precipitation). "
      + "Prefer this over many single get_resort_forecast calls.",
    strict: true,
    input_schema: {
      type: "object",
      properties: {
        resort_ids: { type: "array", items: { type: "string" }, description: "2 to 6 resort ids from list_resorts." },
        date: { type: "string", description: "Day in format YYYY-MM-DD." },
      },
      required: ["resort_ids", "date"],
      additionalProperties: false,
    },
  },
];

// 2) Kleine Helfer
// Ein Fehler, den der Agent sehen darf (er kann dann z.B. eine andere id versuchen)
class ToolFehler extends Error {}

// Das heutige Datum in der Schweiz als "2026-11-29" (Trick: schwedische Schreibweise)
export function heuteInDerSchweiz() {
  return new Date().toLocaleDateString("sv-SE", { timeZone: ZEITZONE });
}

// Wie viele Tage liegt "datum" nach "heute"? (beides "YYYY-MM-DD")
function tageAbstand(heute, datum) {
  return Math.round((Date.parse(datum + "T12:00:00Z") - Date.parse(heute + "T12:00:00Z")) / 86400000);
}

// Datum prüfen: richtiges Format, echtes Datum, heute bis +15 Tage
function pruefeDatum(datum) {
  if (typeof datum !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(datum) || Number.isNaN(Date.parse(datum + "T12:00:00Z"))) {
    throw new ToolFehler("date must be YYYY-MM-DD");
  }
  const abstand = tageAbstand(heuteInDerSchweiz(), datum);
  if (abstand < 0) throw new ToolFehler("date is in the past; only today or later");
  if (abstand > MAX_TAGE_VORAUS) throw new ToolFehler(`date is too far ahead; max ${MAX_TAGE_VORAUS} days`);
  return abstand;
}

// Gebiet über die id finden (nur Skigebiete)
function findeGebiet(id) {
  const gebiet = typeof id === "string" ? SKIGEBIETE.find((ort) => ort.id === id) : null;
  if (!gebiet) throw new ToolFehler(`unknown resort_id "${String(id).slice(0, 40)}"; use ids from list_resorts`);
  return gebiet;
}

// Luftlinie zwischen zwei Punkten in km (Haversine-Formel)
function luftlinieKm(lat1, lon1, lat2, lon2) {
  const rad = (grad) => (grad * Math.PI) / 180;
  const a = Math.sin(rad(lat2 - lat1) / 2) ** 2
    + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lon2 - lon1) / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(a));
}

// Eine Adresse bei Open-Meteo abrufen (max. 8 Sekunden)
async function holeJson(url) {
  const antwort = await fetch(url, { signal: AbortSignal.timeout(WARTEN_MS) });
  if (!antwort.ok) throw new Error(`Open-Meteo antwortet mit ${antwort.status}`);
  return antwort.json();
}

// Wettercode (Zahl) -> kurzer englischer Text für den Agent
function wetterText(code) {
  if (code == null) return "unknown";
  if (code === 0) return "clear";
  if (code <= 2) return "partly cloudy";
  if (code === 3) return "overcast";
  if (code <= 48) return "fog";
  if (code <= 57) return "drizzle";
  if (code <= 67) return "rain";
  if (code <= 77) return "snow";
  if (code <= 82) return "rain showers";
  if (code <= 86) return "snow showers";
  return "thunderstorm";
}

// Runden: 1 Nachkommastelle, fehlende Werte bleiben null
const runde = (wert, stellen = 0) => (wert == null ? null : Number(wert.toFixed(stellen)));

// 3) Die Tools
async function listResorts(eingabe) {
  const stadt = typeof eingabe.near_city === "string" ? eingabe.near_city.trim().slice(0, 80) : "";
  let maxKm = null;
  if (eingabe.max_distance_km != null) {
    if (typeof eingabe.max_distance_km !== "number" || !Number.isFinite(eingabe.max_distance_km)) {
      throw new ToolFehler("max_distance_km must be a number");
    }
    maxKm = Math.min(Math.max(eingabe.max_distance_km, 10), 400);
  }

  let von = null;
  if (stadt) {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(stadt)}`
      + "&countryCode=CH&count=1&language=de";
    const daten = await holeJson(url);
    const treffer = daten.results && daten.results[0];
    if (!treffer) throw new ToolFehler(`city "${stadt}" not found in Switzerland`);
    von = { name: treffer.name, canton: treffer.admin1 || null, lat: treffer.latitude, lon: treffer.longitude };
  }

  let gebiete = SKIGEBIETE.map((ort) => ({
    id: ort.id,
    name: ort.name,
    elevation_m: ort.hoehe,
    distance_km: von ? Math.round(luftlinieKm(von.lat, von.lon, ort.lat, ort.lon)) : null,
  }));
  if (von) {
    gebiete.sort((a, b) => a.distance_km - b.distance_km);
    if (maxKm != null) gebiete = gebiete.filter((g) => g.distance_km <= maxKm);
  }

  return {
    from: von ? `${von.name}${von.canton ? ` (${von.canton})` : ""}` : null,
    note: von ? "distance_km is straight-line distance, not driving time" : undefined,
    resorts: gebiete,
  };
}

async function getResortForecast(eingabe) {
  const gebiet = findeGebiet(eingabe.resort_id);
  const abstand = pruefeDatum(eingabe.date);
  const datum = eingabe.date;

  const url = "https://api.open-meteo.com/v1/forecast"
    + `?latitude=${gebiet.lat}&longitude=${gebiet.lon}&elevation=${gebiet.hoehe}`
    + "&daily=weather_code,temperature_2m_max,temperature_2m_min,snowfall_sum,wind_speed_10m_max,"
    + "sunshine_duration,cloud_cover_mean,precipitation_sum,precipitation_probability_max"
    + "&hourly=snow_depth"
    + `&timezone=${encodeURIComponent(ZEITZONE)}&start_date=${datum}&end_date=${datum}`;
  const daten = await holeJson(url);
  const tag = daten.daily || {};
  const wert = (feld) => (tag[feld] ? tag[feld][0] : null);

  // Schneehöhe um 12:00 Uhr (kommt in Metern)
  let schneeMittag = null;
  if (daten.hourly && daten.hourly.time) {
    const i = daten.hourly.time.indexOf(`${datum}T12:00`);
    if (i >= 0 && daten.hourly.snow_depth[i] != null) schneeMittag = daten.hourly.snow_depth[i] * 100;
  }

  return {
    resort_id: gebiet.id,
    name: gebiet.name,
    date: datum,
    elevation_m: gebiet.hoehe,
    weather: wetterText(wert("weather_code")),
    snow_depth_cm: runde(schneeMittag),
    new_snow_cm: runde(wert("snowfall_sum"), 1),
    temp_max_c: runde(wert("temperature_2m_max"), 1),
    temp_min_c: runde(wert("temperature_2m_min"), 1),
    wind_max_kmh: runde(wert("wind_speed_10m_max")),
    sunshine_h: wert("sunshine_duration") == null ? null : runde(wert("sunshine_duration") / 3600, 1),
    cloud_cover_pct: runde(wert("cloud_cover_mean")),
    precipitation_mm: runde(wert("precipitation_sum"), 1),
    precipitation_probability_pct: runde(wert("precipitation_probability_max")),
    uncertain: abstand > UNSICHER_AB_TAGEN,
    note: "snow_depth_cm is a weather-model estimate at this elevation, not the resort's official snow report",
  };
}

async function compareResorts(eingabe) {
  const ids = Array.isArray(eingabe.resort_ids) ? [...new Set(eingabe.resort_ids)] : [];
  if (ids.length < 2 || ids.length > MAX_VERGLEICH) throw new ToolFehler(`resort_ids must contain 2 to ${MAX_VERGLEICH} different ids`);
  ids.forEach(findeGebiet);  // erst alle prüfen, dann laden
  pruefeDatum(eingabe.date);

  // Alle Gebiete gleichzeitig laden. Fällt eins aus, bleiben die anderen.
  const ergebnisse = await Promise.all(ids.map((id) => getResortForecast({ resort_id: id, date: eingabe.date })
    .catch(() => ({ resort_id: id, name: findeGebiet(id).name, error: true }))));

  const zeilen = ergebnisse.map((e) => (e.error
    ? `${e.name} (${e.resort_id}) | no data`
    : `${e.name} (${e.resort_id}) | ${e.snow_depth_cm ?? "?"} | ${e.new_snow_cm ?? "?"} | ${e.temp_min_c ?? "?"}..${e.temp_max_c ?? "?"} `
      + `| ${e.wind_max_kmh ?? "?"} | ${e.sunshine_h ?? "?"} | ${e.precipitation_mm ?? "?"} (${e.precipitation_probability_pct ?? "?"}%) | ${e.weather}`));

  return {
    date: eingabe.date,
    uncertain: ergebnisse.some((e) => e.uncertain),
    table: [
      "resort | snow depth cm | new snow cm | temp °C min..max | wind max km/h | sunshine h | precip mm (prob) | weather",
      ...zeilen,
    ].join("\n"),
    note: "Model estimates, not official resort snow reports.",
  };
}

const TOOLS = {
  list_resorts: listResorts,
  get_resort_forecast: getResortForecast,
  compare_resorts: compareResorts,
};

// 4) Ein Tool ausführen – so, wie die Agent-Schleife es braucht.
// Gibt immer ein Ergebnis zurück, nie eine Ausnahme:
//   { text: "...JSON für Claude...", istFehler: true/false }
export async function fuehreToolAus(name, eingabe) {
  const tool = TOOLS[name];
  if (!tool) return { text: JSON.stringify({ error: `unknown tool ${String(name).slice(0, 40)}` }), istFehler: true };
  if (!eingabe || typeof eingabe !== "object") return { text: JSON.stringify({ error: "input must be an object" }), istFehler: true };
  try {
    return { text: JSON.stringify(await tool(eingabe)), istFehler: false };
  } catch (fehler) {
    // Eigene Fehler (ToolFehler) darf der Agent lesen. Andere (Netz, Server) nur allgemein.
    const meldung = fehler instanceof ToolFehler ? fehler.message : "weather service not reachable, try again or use other data";
    return { text: JSON.stringify({ error: meldung }), istFehler: true };
  }
}

// Für die Anzeige im Chat: die Namen der Gebiete zu ids (ohne Netz)
export function gebietsName(id) {
  const gebiet = SKIGEBIETE.find((ort) => ort.id === id);
  return gebiet ? gebiet.name : null;
}
