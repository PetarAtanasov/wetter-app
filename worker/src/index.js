// =====================================================================
//  Wetter-Ski-Assistent – Cloudflare Worker (Grundgerüst, Schritt 2)
// =====================================================================
//
//  Was macht diese Datei?
//  Der Browser (unsere Wetter-App) schickt eine Frage an /chat.
//  Der Worker prüft die Frage, zählt mit (Rate-Limit) und antwortet
//  Stück für Stück als "Server-Sent Events" (SSE). So sieht man live,
//  was der Assistent gerade macht.
//
//  Noch gibt es KEINE echte KI: Im MOCK-Modus spielt der Worker eine
//  Beispiel-Antwort ab. Die echte Agent-Schleife kommt in Schritt 4.
//
//  DATENSCHUTZ – wichtige Regeln in dieser Datei:
//   - Wir speichern und loggen KEINE IP-Adressen.
//   - Wir speichern und loggen KEINE Fragen.
//   - Für das Rate-Limit nutzen wir nur einen Hash (eine Art
//     Fingerabdruck) aus geheimem Salz + IP. Aus dem Hash kann man
//     die IP nicht zurückrechnen.
// =====================================================================

// ---------- Feste Grenzen für die Eingabe ----------
const MAX_BODY_BYTES = 8 * 1024; // 8 KB
const MAX_FRAGE_ZEICHEN = 500;
const MAX_VERLAUF_EINTRAEGE = 6;
const MAX_VERLAUF_TEXT = 2000;
const ERLAUBTE_SPRACHEN = ["de", "fr", "it"];
const ERLAUBTE_ROLLEN = ["user", "assistant"];

// Die echte Agent-Schleife mit Claude (Schritt 4)
import { fuehreAgentAus } from "./agent.js";

// Diese Header bekommt JEDE Antwort.
const SICHERHEITS_HEADER = {
  "X-Content-Type-Options": "nosniff", // Browser soll den Typ nicht raten
  "Cache-Control": "no-store", // nichts zwischenspeichern
};

// =====================================================================
//  Einstiegspunkt: Cloudflare ruft fetch() für jede Anfrage auf
// =====================================================================
export default {
  async fetch(request, env, ctx) {
    try {
      return await bearbeite(request, env, ctx);
    } catch {
      // Absichtlich KEINE Details nach aussen geben und nichts loggen,
      // denn ein Fehlerobjekt könnte Teile der Frage enthalten.
      return json({ fehler: "intern" }, 500, corsHeader(request, env));
    }
  },
};

async function bearbeite(request, env, ctx) {
  const url = new URL(request.url);

  // --- CORS-Vorabprüfung (der Browser fragt vorher: "Darf ich?") ---
  if (request.method === "OPTIONS") {
    return vorabpruefung(request, env);
  }

  // --- Gesundheitscheck: zeigt, dass der Worker läuft und in welchem Modus.
  //     "modus" verrät nur echt/mock, NIE den Schlüssel selbst. ---
  if (url.pathname === "/health" && request.method === "GET") {
    return json({ ok: true, modus: istMock(env) ? "mock" : "echt" }, 200, corsHeader(request, env));
  }

  // --- Der eigentliche Chat ---
  if (url.pathname === "/chat" && request.method === "POST") {
    return chat(request, env, ctx);
  }

  return json({ fehler: "nicht_gefunden" }, 404, corsHeader(request, env));
}

// =====================================================================
//  CORS: Welche Webseiten dürfen uns aufrufen?
// =====================================================================

// Liest "a,b,c" aus der Variable ALLOWED_ORIGINS als Liste.
function erlaubteOrigins(env) {
  return (env.ALLOWED_ORIGINS || "")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);
}

function originErlaubt(request, env) {
  const origin = request.headers.get("Origin");
  return origin !== null && erlaubteOrigins(env).includes(origin);
}

// CORS-Header nur zurückgeben, wenn die Origin erlaubt ist.
function corsHeader(request, env) {
  if (!originErlaubt(request, env)) return { Vary: "Origin" };
  return {
    "Access-Control-Allow-Origin": request.headers.get("Origin"),
    Vary: "Origin",
  };
}

function vorabpruefung(request, env) {
  if (!originErlaubt(request, env)) {
    return json({ fehler: "origin" }, 403, { Vary: "Origin" });
  }
  return new Response(null, {
    status: 204,
    headers: {
      ...SICHERHEITS_HEADER,
      ...corsHeader(request, env),
      "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Max-Age": "86400",
    },
  });
}

// =====================================================================
//  POST /chat
// =====================================================================
async function chat(request, env, ctx) {
  const cors = corsHeader(request, env);

  // 1) Nur unsere eigenen Webseiten dürfen chatten.
  if (!originErlaubt(request, env)) {
    return json({ fehler: "origin" }, 403, cors);
  }

  // 2) Es muss JSON sein.
  const typ = request.headers.get("Content-Type") || "";
  if (!typ.toLowerCase().startsWith("application/json")) {
    return json({ fehler: "content_type" }, 400, cors);
  }

  // 3) Grösse prüfen, BEVOR wir das JSON lesen.
  const text = await leseBodyMitLimit(request, MAX_BODY_BYTES);
  if (text === null) {
    return json({ fehler: "zu_gross" }, 413, cors);
  }

  // 4) JSON lesen und Felder prüfen.
  let roh;
  try {
    roh = JSON.parse(text);
  } catch {
    return json({ fehler: "json" }, 400, cors);
  }
  const ergebnis = pruefeEingabe(roh);
  if (ergebnis.fehler) {
    return json({ fehler: ergebnis.fehler }, 400, cors);
  }
  const eingabe = ergebnis.wert; // { frage, lang, verlauf }

  // 5) Rate-Limit (zählt nur gültige Anfragen).
  const limit = await pruefeRateLimit(request, env);
  if (!limit.ok) {
    return json({ fehler: "limit" }, 429, {
      ...cors,
      "Retry-After": String(limit.retryAfter),
    });
  }

  // 6) Antwort als Live-Strom (SSE) starten.
  return starteStream(eingabe, env, ctx, cors);
}

// Liest den Body Stück für Stück und bricht ab, sobald er zu gross ist.
// So kann niemand riesige Datenmengen schicken. Gibt null zurück, wenn
// das Limit überschritten wird.
async function leseBodyMitLimit(request, maxBytes) {
  const angegeben = Number(request.headers.get("Content-Length"));
  if (Number.isFinite(angegeben) && angegeben > maxBytes) return null;
  if (!request.body) return "";

  const leser = request.body.getReader();
  const teile = [];
  let summe = 0;
  while (true) {
    const { done, value } = await leser.read();
    if (done) break;
    summe += value.byteLength;
    if (summe > maxBytes) {
      await leser.cancel();
      return null;
    }
    teile.push(value);
  }
  const alles = new Uint8Array(summe);
  let pos = 0;
  for (const t of teile) {
    alles.set(t, pos);
    pos += t.byteLength;
  }
  return new TextDecoder().decode(alles);
}

// Prüft die Felder. Unbekannte Felder werden einfach ignoriert:
// Wir kopieren nur das, was wir kennen, in ein neues Objekt.
function pruefeEingabe(roh) {
  if (typeof roh !== "object" || roh === null || Array.isArray(roh)) {
    return { fehler: "eingabe" };
  }

  // frage: Text mit 1–500 Zeichen (ohne Leerzeichen am Rand)
  if (typeof roh.frage !== "string") return { fehler: "frage" };
  const frage = roh.frage.trim();
  if (frage.length < 1 || frage.length > MAX_FRAGE_ZEICHEN) {
    return { fehler: "frage" };
  }

  // lang: de, fr oder it
  if (!ERLAUBTE_SPRACHEN.includes(roh.lang)) return { fehler: "lang" };

  // verlauf: optional, höchstens 6 Einträge
  const verlauf = [];
  if (roh.verlauf !== undefined) {
    if (!Array.isArray(roh.verlauf) || roh.verlauf.length > MAX_VERLAUF_EINTRAEGE) {
      return { fehler: "verlauf" };
    }
    for (const e of roh.verlauf) {
      if (
        typeof e !== "object" || e === null ||
        !ERLAUBTE_ROLLEN.includes(e.rolle) ||
        typeof e.text !== "string" ||
        e.text.length > MAX_VERLAUF_TEXT
      ) {
        return { fehler: "verlauf" };
      }
      verlauf.push({ rolle: e.rolle, text: e.text });
    }
  }

  return { wert: { frage, lang: roh.lang, verlauf } };
}

// =====================================================================
//  Rate-Limit mit Workers KV
// =====================================================================
//
//  Wir zählen zwei Dinge:
//   - pro Besucher und Stunde:  ip:<hash>:<YYYY-MM-DDTHH>  (max. MAX_PRO_STUNDE)
//   - für alle zusammen pro Tag: tag:<YYYY-MM-DD>          (max. MAX_PRO_TAG)
//
//  HINWEIS: KV zählt nicht exakt! KV ist für viel Lesen und wenig
//  Schreiben gebaut und braucht bis zu ~60 Sekunden, bis eine Änderung
//  überall auf der Welt sichtbar ist. Kommen zwei Anfragen gleichzeitig,
//  lesen beide z. B. "5" und schreiben beide "6". Es können also ein paar
//  Anfragen mehr durchrutschen. Für unser kleines Projekt reicht das als
//  Schutz vor Missbrauch. (Exakt wäre z. B. ein "Durable Object".)

async function pruefeRateLimit(request, env) {
  const maxStunde = Number(env.MAX_PRO_STUNDE) || 20;
  const maxTag = Number(env.MAX_PRO_TAG) || 300;

  const jetzt = new Date();
  const iso = jetzt.toISOString(); // z. B. 2026-11-29T14:05:00.000Z (UTC)
  const stunde = iso.slice(0, 13); // 2026-11-29T14
  const tag = iso.slice(0, 10); // 2026-11-29

  // Die IP wird SOFORT in einen Hash verwandelt und danach nicht mehr benutzt.
  const hash = await ipHash(request, env);
  const ipSchluessel = `ip:${hash}:${stunde}`;
  const tagSchluessel = `tag:${tag}`;

  const [ipZahl, tagZahl] = await Promise.all([
    leseZahl(env, ipSchluessel),
    leseZahl(env, tagSchluessel),
  ]);

  if (ipZahl >= maxStunde) {
    return { ok: false, retryAfter: sekundenBisNaechsteStunde(jetzt) };
  }
  if (tagZahl >= maxTag) {
    return { ok: false, retryAfter: sekundenBisMorgen(jetzt) };
  }

  // Zähler erhöhen. expirationTtl = nach so vielen Sekunden löscht KV
  // den Eintrag von selbst. So bleiben keine alten Daten liegen.
  await Promise.all([
    env.RATE_LIMIT.put(ipSchluessel, String(ipZahl + 1), { expirationTtl: 2 * 60 * 60 }),
    env.RATE_LIMIT.put(tagSchluessel, String(tagZahl + 1), { expirationTtl: 2 * 24 * 60 * 60 }),
  ]);
  return { ok: true };
}

async function leseZahl(env, schluessel) {
  const wert = await env.RATE_LIMIT.get(schluessel);
  return Number(wert) || 0;
}

// SHA-256(IP_SALZ + IP), gekürzt auf 16 Hex-Zeichen.
// Das Salz ist geheim. Ohne Salz könnte jemand einfach alle IPs
// durchprobieren und so den Hash zurückrechnen.
async function ipHash(request, env) {
  const ip = request.headers.get("CF-Connecting-IP") || "unbekannt";
  const salz = env.IP_SALZ || "";
  const daten = new TextEncoder().encode(salz + ip);
  const digest = await crypto.subtle.digest("SHA-256", daten);
  const hex = [...new Uint8Array(digest)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return hex.slice(0, 16);
}

function sekundenBisNaechsteStunde(jetzt) {
  const naechste = new Date(jetzt);
  naechste.setUTCMinutes(60, 0, 0);
  return Math.max(1, Math.ceil((naechste - jetzt) / 1000));
}

function sekundenBisMorgen(jetzt) {
  const morgen = new Date(jetzt);
  morgen.setUTCHours(24, 0, 0, 0);
  return Math.max(1, Math.ceil((morgen - jetzt) / 1000));
}

// =====================================================================
//  Server-Sent Events (SSE)
// =====================================================================
//
//  Ein TransformStream ist wie ein Rohr: Auf der einen Seite (writable)
//  schreiben wir hinein, die andere Seite (readable) geben wir sofort
//  als Antwort an den Browser. So kommt jede Nachricht live an.

function starteStream(eingabe, env, ctx, cors) {
  const { readable, writable } = new TransformStream();
  const writer = writable.getWriter();
  const sende = macheSender(writer);

  // Die Arbeit läuft im Hintergrund weiter, während die Antwort schon
  // zum Browser unterwegs ist. waitUntil sagt Cloudflare: "Warte darauf."
  ctx.waitUntil(arbeite(eingabe, env, sende, writer));

  return new Response(readable, {
    status: 200,
    headers: {
      ...SICHERHEITS_HEADER,
      ...cors,
      "Content-Type": "text/event-stream; charset=utf-8",
    },
  });
}

// ---------------------------------------------------------------------
//  sende(event, daten) – schickt EIN Event an den Browser.
//  Format laut SSE-Standard:
//     event: <name>
//     data: <JSON>
//     (leere Zeile)
// ---------------------------------------------------------------------
function macheSender(writer) {
  const encoder = new TextEncoder();
  return async function sende(event, daten = {}) {
    const zeilen = `event: ${event}\ndata: ${JSON.stringify(daten)}\n\n`;
    await writer.write(encoder.encode(zeilen));
  };
}

// Übungsmodus, wenn MOCK = "1" oder wenn kein (oder ein leerer) Schlüssel gesetzt ist
function istMock(env) {
  return env.MOCK === "1" || !(typeof env.ANTHROPIC_API_KEY === "string" && env.ANTHROPIC_API_KEY.trim());
}

// Entscheidet: Übungsmodus (Mock) oder die echte KI.
async function arbeite(eingabe, env, sende, writer) {
  try {
    if (istMock(env)) {
      await mockAblauf(eingabe, sende);
    } else {
      // Die echte Agent-Schleife: Claude ruft selbst die Tools auf (src/agent.js)
      await fuehreAgentAus(eingabe, env, sende);
    }
    await sende("done", {});
  } catch {
    // Keine Details nach aussen, nichts loggen.
    try {
      await sende("error", { code: "intern" });
      await sende("done", {});
    } catch {
      // Browser hat die Verbindung schon geschlossen – egal.
    }
  } finally {
    try {
      await writer.close();
    } catch {
      // schon geschlossen
    }
  }
}

// =====================================================================
//  MOCK-Modus: spielt einen Beispiel-Ablauf ab (ohne KI, ohne Kosten)
// =====================================================================
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

const MOCK_TEXTE = {
  de: {
    status: "Ich suche Skigebiete…",
    antwort:
      "Für morgen sieht [[berg-engelberg]] am besten aus: viel Neuschnee und wenig Wind. " +
      "[[berg-andermatt]] ist eine gute Alternative, dort ist es aber kälter.",
  },
  fr: {
    status: "Je cherche des domaines skiables…",
    antwort:
      "Pour demain, [[berg-engelberg]] semble le meilleur choix : beaucoup de neige fraîche et peu de vent. " +
      "[[berg-andermatt]] est une bonne alternative, mais il y fait plus froid.",
  },
  it: {
    status: "Cerco comprensori sciistici…",
    antwort:
      "Per domani [[berg-engelberg]] sembra il migliore: molta neve fresca e poco vento. " +
      "[[berg-andermatt]] è una buona alternativa, ma lì fa più freddo.",
  },
};

// Gleiches Event-Format wie die echte Agent-Schleife (src/agent.js):
//   status { schritt }, tool { id, name, eingabe }, tool_fertig { id, ok }, answer { text }
// Der Browser übersetzt die Schritte selbst in die gewählte Sprache.
async function mockAblauf(eingabe, sende) {
  const t = MOCK_TEXTE[eingabe.lang];

  await sende("status", { schritt: "denkt" });
  await pause(500);

  await sende("tool", { id: "mock_1", name: "list_resorts", eingabe: { stadt: "Zürich", max_km: 150 } });
  await pause(700);
  await sende("tool_fertig", { id: "mock_1", ok: true });
  await sende("status", { schritt: "denkt" });
  await pause(400);

  await sende("tool", {
    id: "mock_2",
    name: "compare_resorts",
    eingabe: { gebiete: ["Engelberg", "Andermatt", "Flumserberg"] },
  });
  await pause(900);
  await sende("tool_fertig", { id: "mock_2", ok: true });
  await sende("status", { schritt: "denkt" });
  await pause(500);

  await sende("answer", { text: t.antwort });
}

// =====================================================================
//  Kleine Hilfsfunktion für JSON-Antworten
// =====================================================================
function json(daten, status, extraHeader = {}) {
  return new Response(JSON.stringify(daten), {
    status,
    headers: {
      ...SICHERHEITS_HEADER,
      ...extraHeader,
      "Content-Type": "application/json; charset=utf-8",
    },
  });
}
