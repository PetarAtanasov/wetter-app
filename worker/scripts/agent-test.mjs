// Testet die Agent-Schleife OHNE echte KI und ohne Kosten.
// Statt Claude antwortet ein "Schauspieler" (wir ersetzen fetch für api.anthropic.com):
//   Runde 1: "Bitte führe list_resorts und compare_resorts aus"
//   Runde 2: "Hier ist meine Antwort"
// Die Tools laufen echt (Open-Meteo). Starten im Ordner worker:  node scripts/agent-test.mjs
import { fuehreAgentAus } from "../src/agent.js";

const echtesFetch = globalThis.fetch;
const anfragen = [];   // was die Schleife an "Claude" geschickt hat

globalThis.fetch = async (url, optionen) => {
  const adresse = typeof url === "string" ? url : url.url;
  if (!adresse.startsWith("https://api.anthropic.com")) return echtesFetch(url, optionen);
  const body = JSON.parse(optionen.body);
  anfragen.push(body);
  const runde = anfragen.length;
  const antwort = runde === 1
    ? {
      stop_reason: "tool_use",
      content: [
        { type: "text", text: "Ich prüfe die Gebiete." },
        { type: "tool_use", id: "toolu_1", name: "list_resorts", input: { near_city: "Zürich", max_distance_km: 90 } },
        { type: "tool_use", id: "toolu_2", name: "compare_resorts", input: { resort_ids: ["berg-hoch-ybrig", "berg-stoos", "berg-flumserberg"], date: "2026-12-05" } },
      ],
    }
    : {
      stop_reason: "end_turn",
      content: [{ type: "text", text: "**[[berg-flumserberg]]** ist am besten. Alternativen: [[berg-stoos]], [[berg-hoch-ybrig]]." }],
    };
  return new Response(JSON.stringify({
    id: `msg_${runde}`, type: "message", role: "assistant", model: body.model,
    stop_sequence: null, usage: { input_tokens: 10, output_tokens: 10 }, ...antwort,
  }), { status: 200, headers: { "content-type": "application/json", "request-id": "req_test" } });
};

const events = [];
const sende = async (event, daten) => { events.push([event, daten]); console.log(event.padEnd(12), JSON.stringify(daten)); };

await fuehreAgentAus(
  { frage: "Wo kann ich diesen Samstag nahe Zürich Ski fahren?", lang: "de", verlauf: [] },
  { ANTHROPIC_API_KEY: "test-nur-lokal", MODEL: "claude-haiku-5-5" },
  sende,
);

let fehler = 0;
const pruefe = (name, ok) => { console.log(`${ok ? "✅" : "❌"} ${name}`); if (!ok) fehler++; };
console.log("");
pruefe("2 Anfragen an Claude", anfragen.length === 2);
pruefe("Modell claude-haiku-5-5, effort low", anfragen[0].model === "claude-haiku-5-5" && anfragen[0].output_config?.effort === "low");
pruefe("Datum und Sprache in der Frage", /Today: \d{4}-\d{2}-\d{2} \(\w+day\)/.test(anfragen[0].messages.at(-1).content) && /German/.test(anfragen[0].messages.at(-1).content));
const ergebnisNachricht = anfragen[1].messages.at(-1);
pruefe("beide Tool-Ergebnisse in EINER Nachricht", ergebnisNachricht.role === "user" && ergebnisNachricht.content.length === 2 && ergebnisNachricht.content.every((b) => b.type === "tool_result"));
pruefe("Tool-Ergebnis enthält echte Tabelle", ergebnisNachricht.content[1].content.includes("Flumserberg"));
pruefe("2 tool-Events mit Gebietsnamen", events.filter(([e]) => e === "tool").length === 2 && JSON.stringify(events).includes("Hoch-Ybrig"));
pruefe("answer-Event mit [[ids]]", events.some(([e, d]) => e === "answer" && d.text.includes("[[berg-flumserberg]]")));
pruefe("kein API-Schlüssel in den Events", !JSON.stringify(events).includes("test-nur-lokal"));
console.log(fehler === 0 ? "\nAlles in Ordnung ✅" : `\n${fehler} Problem(e) ❌`);
// exitCode statt process.exit(): sonst stürzt Node unter Windows mit offenen Verbindungen ab
process.exitCode = fehler ? 1 : 0;
