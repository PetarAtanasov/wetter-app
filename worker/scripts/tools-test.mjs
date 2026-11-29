// Testet die drei Tools direkt – ohne KI, ohne Kosten.
// Starten im Ordner worker:  node scripts/tools-test.mjs
// Braucht Internet (Open-Meteo).
import { fuehreToolAus, heuteInDerSchweiz } from "../src/tools.js";

let fehlerAnzahl = 0;
function pruefe(name, bedingung, info = "") {
  console.log(`${bedingung ? "✅" : "❌"} ${name}${info ? ` – ${info}` : ""}`);
  if (!bedingung) fehlerAnzahl++;
}

// Nächster Samstag (oder heute, wenn heute Samstag ist)
const heute = heuteInDerSchweiz();
const d = new Date(heute + "T12:00:00Z");
d.setUTCDate(d.getUTCDate() + ((6 - d.getUTCDay() + 7) % 7));
const samstag = d.toISOString().slice(0, 10);
console.log(`Heute: ${heute}, Samstag: ${samstag}\n`);

// 1) list_resorts nahe Zürich
let r = await fuehreToolAus("list_resorts", { near_city: "Zürich", max_distance_km: 120 });
let daten = JSON.parse(r.text);
pruefe("list_resorts nahe Zürich", !r.istFehler && daten.resorts.length > 0,
  daten.resorts?.map((g) => `${g.name} ${g.distance_km} km`).join(", "));
pruefe("sortiert nach Entfernung", daten.resorts?.every((g, i, a) => i === 0 || a[i - 1].distance_km <= g.distance_km));
pruefe("keine Nicht-Skigebiete", !daten.resorts?.some((g) => ["berg-saentis", "berg-pilatus", "berg-jungfraujoch"].includes(g.id)));

// 2) list_resorts ohne Stadt
r = await fuehreToolAus("list_resorts", {});
daten = JSON.parse(r.text);
pruefe("list_resorts ohne Stadt", !r.istFehler && daten.resorts.length === 15, `${daten.resorts?.length} Gebiete`);

// 3) get_resort_forecast
r = await fuehreToolAus("get_resort_forecast", { resort_id: "berg-flumserberg", date: samstag });
daten = JSON.parse(r.text);
pruefe("get_resort_forecast Flumserberg", !r.istFehler && daten.temp_max_c != null, r.text.slice(0, 220));

// 4) compare_resorts
r = await fuehreToolAus("compare_resorts", { resort_ids: ["berg-flumserberg", "berg-hoch-ybrig", "berg-laax"], date: samstag });
daten = JSON.parse(r.text);
pruefe("compare_resorts", !r.istFehler && daten.table.split("\n").length === 4);
console.log("\n" + (daten.table || r.text) + "\n");

// 5) Fehlerfälle: der Agent bekommt eine klare Meldung, nichts stürzt ab
const faelle = [
  ["unbekannte id", "get_resort_forecast", { resort_id: "berg-saentis", date: samstag }],
  ["Datum in der Vergangenheit", "get_resort_forecast", { resort_id: "berg-laax", date: "2020-01-01" }],
  ["Datum zu weit weg", "get_resort_forecast", { resort_id: "berg-laax", date: "2099-01-01" }],
  ["falsches Datumsformat", "get_resort_forecast", { resort_id: "berg-laax", date: "Samstag" }],
  ["nur 1 Gebiet im Vergleich", "compare_resorts", { resort_ids: ["berg-laax"], date: samstag }],
  ["7 Gebiete im Vergleich", "compare_resorts", { resort_ids: ["berg-laax", "berg-elm", "berg-stoos", "berg-davos", "berg-arosa", "berg-zermatt", "berg-verbier"], date: samstag }],
  ["Stadt nicht gefunden", "list_resorts", { near_city: "Xyzqwertstadt" }],
  ["unbekanntes Tool", "delete_everything", {}],
];
for (const [name, tool, eingabe] of faelle) {
  r = await fuehreToolAus(tool, eingabe);
  pruefe(`Fehler: ${name}`, r.istFehler === true, JSON.parse(r.text).error);
}

console.log(fehlerAnzahl === 0 ? "\nAlles in Ordnung ✅" : `\n${fehlerAnzahl} Problem(e) ❌`);
// exitCode statt process.exit(): sonst stürzt Node unter Windows mit offenen Verbindungen ab
process.exitCode = fehlerAnzahl === 0 ? 0 : 1;
