// ===================================================
// Wetter Schweiz – die Logik
// Wir benutzen die kostenlose Open-Meteo API (kein Schlüssel nötig)
// ===================================================

// 1) Feste Daten
// Die Städte und Bergorte stehen in orte.js (eine Quelle für App und Ski-Assistent).
// orte.js wird vor app.js geladen und legt globalThis.WETTER_ORTE an.
const { STAEDTE, BERGE } = globalThis.WETTER_ORTE;

// Projektion: Breite/Länge (lat/lon) -> x/y auf der Karte (viewBox 0 0 1000 641)
const KARTE = { lon0: 5.956259562595619, lat0: 47.80080240881932, k: 0.6845471059286887, s: 323.8461560973705 };
const KARTE_BREITE = 1000;
const KARTE_HOEHE = 641;
// Ab dieser Breite der Karte (in Pixeln) gelten die "gross"-Seiten
const NAMEN_AB = 540;
// Adresse (#ort) für einen gesuchten Ort. Er steht NICHT auf der Karte,
// sondern nur in der Detailansicht.
const SUCH_ID = "ort";
const SPRACHEN = ["de", "fr", "it"];

// 2) Alle Texte in drei Sprachen
// Neue Texte immer in ALLEN drei Sprachen eintragen.
const TEXTE = {
  de: {
    locale: "de-CH",                 // für Datum und Wochentage
    titel: "Wetter Schweiz",
    flagge: "Schweiz",
    sprache: "Sprache",
    ansicht: "Ansicht",
    staedte: "Städte",
    berge: "Berge",
    karteStadt: "Karte der Schweiz: Stadt wählen",
    karteBerg: "Karte der Schweiz: Bergort wählen",
    suchLabel: "Ort in der Schweiz suchen",
    platzhalter: "Ort suchen …",
    suchen: "Suchen",
    tage5: "5 Tage",
    heute: "Heute",                  // kurz, in der Tageszeile
    heuteLang: "Heute",              // zum Vorlesen
    gefuehlt: "Gefühlt",
    wind: "Wind",
    feuchte: "Feuchte",
    regen: "Regen",
    schneehoehe: "Schneehöhe",
    neuschnee: "Neuschnee",
    hoch: "H",                       // kurz für Höchstwert
    tief: "T",                       // kurz für Tiefstwert
    hochLang: "Höchstwert",
    tiefLang: "Tiefstwert",
    grad: "Grad",
    // Zum Vorlesen in der Tageszeile: "14 bis 8 Grad"
    spanne: (hoch, tief) => `${hoch} bis ${tief} Grad`,
    sonnenauf: "Sonnenaufgang",
    sonnenunter: "Sonnenuntergang",
    meter: "m ü. M.",                // Meter über Meer
    keineDaten: "noch keine Wetterdaten",
    // Uhrzeit so, wie man sie in der Sprache schreibt
    uhr: (zeit) => zeit,
    // Offline-Hinweis. "datum" gibt es nur, wenn die Daten nicht von heute sind.
    offline: (zeit, datum) => (datum ? `Offline · Stand ${datum}, ${zeit}` : `Offline · Stand ${zeit}`),
    update: "Neue Version · Neu laden",
    nochmal: "Erneut versuchen",
    nichtGefunden: "Ort nicht gefunden.",
    leer: "Bitte gib einen Ort ein.",
    keinInternet: "Keine Verbindung zum Wetter-Server. Bitte prüfe dein Internet.",
    server: "Der Server antwortet nicht. Bitte später nochmal versuchen.",
    vorschlaege: "Vorschläge",
    plz: "PLZ",                      // zum Vorlesen: "Kaisten, PLZ 5082, Aargau"
    favoriten: "Favoriten",
    favorit: "Favorit",              // Stern-Knopf (gedrückt = ist Favorit)
    favNeu: (name) => `${name} ist jetzt ein Favorit.`,
    favWeg: (name) => `${name} ist kein Favorit mehr.`,
    // Temperatur-Kurve zum Vorlesen
    kurve: (tief, tiefUm, hoch, hochUm) => `Temperaturverlauf: am kältesten ${tief} Grad um ${tiefUm}, am wärmsten ${hoch} Grad um ${hochUm}`,
    // KI-Ski-Assistent
    assiTitel: "Ski-Assistent",
    assiTipp: "Frag die KI nach Skigebieten",
    assiKi: "KI-Assistent – Angaben ohne Gewähr",
    assiLabel: "Deine Frage",
    assiPlatzhalter: "Frag nach Skigebieten …",
    senden: "Senden",
    schliessen: "Schliessen",
    assiIntro: "Hallo! Ich vergleiche Schnee und Wetter in Schweizer Skigebieten und empfehle dir eines. Zum Beispiel:",
    assiBeispiele: [
      "Wo kann ich diesen Samstag nahe Zürich am besten Ski fahren?",
      "Wo gibt es morgen am meisten Neuschnee?",
      "Laax oder Flumserberg am Sonntag?",
    ],
    assiDenkt: "Denkt nach …",
    assiTools: (anzahl) => `Benutzte Tools (${anzahl})`,
    toolListe: (stadt, km) => `Skigebiete suchen${stadt ? ` nahe ${stadt}` : ""}${km ? `, bis ${km} km` : ""}`,
    toolWetter: (gebiet, datum) => `Wetter prüfen: ${gebiet}${datum ? `, ${datum}` : ""}`,
    toolVergleich: (gebiete, datum) => `Vergleichen: ${gebiete}${datum ? ` (${datum})` : ""}`,
    assiGekuerzt: "(Antwort gekürzt)",
    assiDatenschutz: "Deine Frage wird zur Beantwortung an Anthropic (Claude) gesendet. Bitte keine persönlichen Daten eingeben.",
    datenschutz: "Datenschutz",
    quelle: "Wetterdaten: Open-Meteo.com",
    assiFehler: {
      limit: "Du hast das Limit erreicht. Bitte versuche es später nochmal.",
      ueberlastet: "Der KI-Dienst ist gerade überlastet. Bitte gleich nochmal versuchen.",
      offline: "Keine Verbindung zum Assistenten. Bitte prüfe dein Internet.",
      ungueltig: "Die Frage ist zu lang oder ungültig (max. 500 Zeichen).",
      abgelehnt: "Dazu kann ich leider nichts sagen.",
      allgemein: "Etwas hat nicht geklappt. Bitte versuche es nochmal.",
    },
    wetter: {
      klarTag: "Klarer Himmel", klarNacht: "Klar", leicht: "Leicht bewölkt", bewoelkt: "Bewölkt",
      nebel: "Nebel", niesel: "Nieselregen", regen: "Regen", schnee: "Schnee",
      schauer: "Regenschauer", schneeschauer: "Schneeschauer", gewitter: "Gewitter", keine: "Keine Angabe",
    },
  },
  fr: {
    locale: "fr-CH",
    titel: "Météo Suisse",
    flagge: "Suisse",
    sprache: "Langue",
    ansicht: "Affichage",
    staedte: "Villes",
    berge: "Montagne",
    karteStadt: "Carte de la Suisse : choisir une ville",
    karteBerg: "Carte de la Suisse : choisir un lieu de montagne",
    suchLabel: "Rechercher un lieu en Suisse",
    platzhalter: "Rechercher …",
    suchen: "Rechercher",
    tage5: "5 jours",
    heute: "Auj.",
    heuteLang: "Aujourd’hui",
    gefuehlt: "Ressenti",
    wind: "Vent",
    feuchte: "Humidité",
    regen: "Pluie",
    schneehoehe: "Enneigement",
    neuschnee: "Neige fraîche",
    hoch: "max",
    tief: "min",
    hochLang: "maximum",
    tiefLang: "minimum",
    grad: "degrés",
    spanne: (hoch, tief) => `max ${hoch} degrés, min ${tief} degrés`,
    sonnenauf: "Lever du soleil",
    sonnenunter: "Coucher du soleil",
    meter: "m s. m.",
    keineDaten: "pas encore de données météo",
    uhr: (zeit) => zeit.replace(":", " h "),   // "14 h 05"
    offline: (zeit, datum) => (datum ? `Hors ligne · ${datum}, ${zeit}` : `Hors ligne · données de ${zeit}`),
    update: "Nouvelle version · Recharger",
    nochmal: "Réessayer",
    nichtGefunden: "Lieu introuvable.",
    leer: "Veuillez saisir un lieu.",
    keinInternet: "Pas de connexion au serveur météo. Vérifiez votre connexion Internet.",
    server: "Le serveur ne répond pas. Veuillez réessayer plus tard.",
    vorschlaege: "Suggestions",
    plz: "NPA",                      // numéro postal d'acheminement
    favoriten: "Favoris",
    favorit: "Favori",
    favNeu: (name) => `${name} a été ajouté aux favoris.`,
    favWeg: (name) => `${name} a été retiré des favoris.`,
    kurve: (tief, tiefUm, hoch, hochUm) => `Évolution de la température : minimum ${tief} degrés à ${tiefUm}, maximum ${hoch} degrés à ${hochUm}`,
    assiTitel: "Assistant ski",
    assiTipp: "Demande à l’IA où skier",
    assiKi: "Assistant IA – sans garantie",
    assiLabel: "Ta question",
    assiPlatzhalter: "Pose une question sur les domaines skiables …",
    senden: "Envoyer",
    schliessen: "Fermer",
    assiIntro: "Bonjour ! Je compare la neige et la météo des domaines skiables suisses et je t’en recommande un. Par exemple :",
    assiBeispiele: [
      "Où skier ce samedi près de Zurich ?",
      "Où y aura-t-il le plus de neige fraîche demain ?",
      "Laax ou Flumserberg dimanche ?",
    ],
    assiDenkt: "Réflexion …",
    assiTools: (anzahl) => `Outils utilisés (${anzahl})`,
    toolListe: (stadt, km) => `Recherche des domaines${stadt ? ` près de ${stadt}` : ""}${km ? `, jusqu’à ${km} km` : ""}`,
    toolWetter: (gebiet, datum) => `Météo : ${gebiet}${datum ? `, ${datum}` : ""}`,
    toolVergleich: (gebiete, datum) => `Comparaison : ${gebiete}${datum ? ` (${datum})` : ""}`,
    assiGekuerzt: "(réponse abrégée)",
    assiDatenschutz: "Ta question est envoyée à Anthropic (Claude) pour y répondre. Merci de ne pas saisir de données personnelles.",
    datenschutz: "Protection des données",
    quelle: "Données météo : Open-Meteo.com",
    assiFehler: {
      limit: "Tu as atteint la limite. Merci de réessayer plus tard.",
      ueberlastet: "Le service IA est surchargé. Réessaie dans un instant.",
      offline: "Pas de connexion à l’assistant. Vérifie ta connexion Internet.",
      ungueltig: "La question est trop longue ou invalide (500 caractères max.).",
      abgelehnt: "Je ne peux malheureusement pas répondre à cela.",
      allgemein: "Quelque chose n’a pas fonctionné. Réessaie.",
    },
    wetter: {
      klarTag: "Ciel dégagé", klarNacht: "Dégagé", leicht: "Peu nuageux", bewoelkt: "Nuageux",
      nebel: "Brouillard", niesel: "Bruine", regen: "Pluie", schnee: "Neige",
      schauer: "Averses", schneeschauer: "Averses de neige", gewitter: "Orage", keine: "Pas de données",
    },
  },
  it: {
    locale: "it-CH",
    titel: "Meteo Svizzera",
    flagge: "Svizzera",
    sprache: "Lingua",
    ansicht: "Vista",
    staedte: "Città",
    berge: "Montagna",
    karteStadt: "Mappa della Svizzera: scegli una città",
    karteBerg: "Mappa della Svizzera: scegli una località di montagna",
    suchLabel: "Cerca una località in Svizzera",
    platzhalter: "Cerca …",
    suchen: "Cerca",
    tage5: "5 giorni",
    heute: "Oggi",
    heuteLang: "Oggi",
    gefuehlt: "Percepita",
    wind: "Vento",
    feuchte: "Umidità",
    regen: "Pioggia",
    schneehoehe: "Neve al suolo",
    neuschnee: "Neve fresca",
    hoch: "max",
    tief: "min",
    hochLang: "massima",
    tiefLang: "minima",
    grad: "gradi",
    spanne: (hoch, tief) => `massima ${hoch} gradi, minima ${tief} gradi`,
    sonnenauf: "Alba",
    sonnenunter: "Tramonto",
    meter: "m s.l.m.",
    keineDaten: "ancora nessun dato meteo",
    uhr: (zeit) => zeit,
    offline: (zeit, datum) => (datum ? `Offline · dati: ${datum}, ${zeit}` : `Offline · dati delle ${zeit}`),
    update: "Nuova versione · Ricarica",
    nochmal: "Riprova",
    nichtGefunden: "Località non trovata.",
    leer: "Inserisci una località.",
    keinInternet: "Nessuna connessione al server meteo. Controlla la connessione Internet.",
    server: "Il server non risponde. Riprova più tardi.",
    vorschlaege: "Suggerimenti",
    plz: "NPA",                      // numero postale di avviamento
    favoriten: "Preferiti",
    favorit: "Preferito",
    favNeu: (name) => `${name} è stato aggiunto ai preferiti.`,
    favWeg: (name) => `${name} è stato rimosso dai preferiti.`,
    kurve: (tief, tiefUm, hoch, hochUm) => `Andamento della temperatura: minima ${tief} gradi alle ${tiefUm}, massima ${hoch} gradi alle ${hochUm}`,
    assiTitel: "Assistente sci",
    assiTipp: "Chiedi all’IA dove sciare",
    assiKi: "Assistente IA – senza garanzia",
    assiLabel: "La tua domanda",
    assiPlatzhalter: "Chiedi dei comprensori sciistici …",
    senden: "Invia",
    schliessen: "Chiudi",
    assiIntro: "Ciao! Confronto neve e meteo nei comprensori sciistici svizzeri e te ne consiglio uno. Per esempio:",
    assiBeispiele: [
      "Dove sciare questo sabato vicino a Zurigo?",
      "Dove ci sarà più neve fresca domani?",
      "Laax o Flumserberg domenica?",
    ],
    assiDenkt: "Sto pensando …",
    assiTools: (anzahl) => `Strumenti usati (${anzahl})`,
    toolListe: (stadt, km) => `Cerco comprensori${stadt ? ` vicino a ${stadt}` : ""}${km ? `, fino a ${km} km` : ""}`,
    toolWetter: (gebiet, datum) => `Meteo: ${gebiet}${datum ? `, ${datum}` : ""}`,
    toolVergleich: (gebiete, datum) => `Confronto: ${gebiete}${datum ? ` (${datum})` : ""}`,
    assiGekuerzt: "(risposta abbreviata)",
    assiDatenschutz: "La tua domanda viene inviata ad Anthropic (Claude) per la risposta. Non inserire dati personali.",
    datenschutz: "Protezione dei dati",
    quelle: "Dati meteo: Open-Meteo.com",
    assiFehler: {
      limit: "Hai raggiunto il limite. Riprova più tardi.",
      ueberlastet: "Il servizio IA è sovraccarico. Riprova tra poco.",
      offline: "Nessuna connessione all’assistente. Controlla la connessione Internet.",
      ungueltig: "La domanda è troppo lunga o non valida (max. 500 caratteri).",
      abgelehnt: "Purtroppo non posso rispondere a questo.",
      allgemein: "Qualcosa non ha funzionato. Riprova.",
    },
    wetter: {
      klarTag: "Cielo sereno", klarNacht: "Sereno", leicht: "Poco nuvoloso", bewoelkt: "Nuvoloso",
      nebel: "Nebbia", niesel: "Pioviggine", regen: "Pioggia", schnee: "Neve",
      schauer: "Rovesci", schneeschauer: "Rovesci di neve", gewitter: "Temporale", keine: "Nessun dato",
    },
  },
};

// 3) Elemente aus dem HTML holen
const formular = document.getElementById("such-formular");
const eingabe = document.getElementById("stadt-eingabe");
const ueberschrift = document.getElementById("stadt-name");
const meldung = document.getElementById("meldung");
const nochmalKnopf = document.getElementById("nochmal-knopf");
const updateKnopf = document.getElementById("update-knopf");
const heuteDatum = document.getElementById("heute-datum");
const offlineHinweis = document.getElementById("offline-hinweis");
const landkarte = document.querySelector(".landkarte");
const buehne = document.querySelector(".buehne");
const markerEbene = document.getElementById("marker-ebene");
const ueberschriftName = document.getElementById("stadt-titel");
const ueberschriftZusatz = document.getElementById("stadt-datum");
const temperatur = document.getElementById("temperatur");
const temperaturTief = document.getElementById("temperatur-tief");
const wetterIcon = document.querySelector("#wetter-icon use");
const beschreibung = document.getElementById("beschreibung");
const detailsZeile = document.getElementById("details-zeile");
const tageListe = document.getElementById("vorhersage");
const sprachKnoepfe = document.querySelectorAll("[data-sprache]");
const ansichtKnoepfe = document.querySelectorAll("[data-ansicht]");
const vorschlagListe = document.getElementById("vorschlaege");
const favoritenNav = document.getElementById("favoriten");
const favoritenListe = document.getElementById("favoriten-liste");
const sternKnopf = document.getElementById("stern-knopf");
const kurve = document.getElementById("kurve");
const kurveFlaeche = document.getElementById("kurve-flaeche");
const kurveLinie = document.getElementById("kurve-linie");
const kurveVorbei = document.getElementById("kurve-vorbei");
const kurveJetzt = document.getElementById("kurve-jetzt");
const kurveHoch = document.getElementById("kurve-hoch");
const kurveTief = document.getElementById("kurve-tief");
const kurveStunden = document.querySelectorAll(".kurve-stunde");

// 4) Zustand: was gerade ausgewählt ist
let sprache = startSprache();    // "de", "fr" oder "it"
let ansicht = "stadt";           // "stadt" = Städte-Karte, "berg" = Berge-Karte
let gewaehlteId = STAEDTE[0].id; // welcher Ort gerade gezeigt wird
let gewaehlterTag = 0;           // 0 = heute, 1–4 = spätere Tage
let gesuchterOrt = null;         // zuletzt gesuchter Ort (nicht auf der Karte)
let letzteStadt = STAEDTE[0].id; // dorthin führt der Knopf "Städte"
let letzterBerg = BERGE[0].id;   // dorthin führt der Knopf "Berge"
let meldungsTimer = null;
// Zähler für Suchen: So erkennen wir, ob eine Antwort veraltet ist
// (eine ältere Antwort darf nie eine neuere überschreiben)
let anfrageNummer = 0;
// Lädt gerade eine Gruppe (Städte / Berge)? Dann nicht nochmal anfragen.
const laedtGerade = { stadt: false, berg: false };
// Ist das Laden einer Gruppe fehlgeschlagen? Dann gibt es "Erneut versuchen".
const fehlerBei = { stadt: false, berg: false };
// Favoriten: die ids in der gewählten Reihenfolge (z.B. ["zuerich", "fav-2657896"])
let favoriten = [];
// Eigene Orte: gesuchte Orte, die ein Favorit sind (stehen nicht auf der Karte).
// Ihre id beginnt mit "fav-", z.B. #fav-2657896. So klappt auch das Neuladen.
const eigeneOrte = [];

// 5) Sprache: Startsprache, Texte, Namen und Datum
// Startsprache: zuerst die gespeicherte Wahl, sonst die Sprache des Browsers
function startSprache() {
  try {
    const gespeichert = localStorage.getItem("sprache");
    if (SPRACHEN.includes(gespeichert)) return gespeichert;
  } catch (fehler) {
    // Speicher blockiert: dann eben die Browser-Sprache
  }
  const browser = (navigator.language || "de").slice(0, 2).toLowerCase();
  return browser === "fr" || browser === "it" ? browser : "de";
}

// Die Texte der aktuellen Sprache, z.B. text().wind -> "Wind" / "Vent" / "Vento"
function text() {
  return TEXTE[sprache];
}

// Name eines Ortes in der aktuellen Sprache (Berge haben nur einen Namen)
function ortName(ort) {
  return typeof ort.name === "string" ? ort.name : ort.name[sprache];
}

// Erster Buchstabe groß: "mer. 12 nov." -> "Mer. 12 nov."
function gross(wort) {
  return wort.charAt(0).toUpperCase() + wort.slice(1);
}

// Datum kurz schreiben, mit einheitlichen Punkten in allen Sprachen.
// Der Browser kürzt jede Sprache anders: Deutsch "Fr., 27. Nov." aber nur "Fr",
// Italienisch ganz ohne Punkte ("ven 27 nov"). Darum setzen wir selbst einen Punkt
// hinter jedes GEKÜRZTE Wort. Ungekürzte Wörter ("Mai", "Juli") bleiben ohne Punkt.
function mitPunkten(datum, optionen) {
  const locale = text().locale;
  // Die langen Namen zum Vergleichen: "Freitag", "November"
  const lang = {
    weekday: datum.toLocaleDateString(locale, { weekday: "long" }),
    month: datum.toLocaleDateString(locale, { month: "long" }),
  };
  return new Intl.DateTimeFormat(locale, optionen).formatToParts(datum)
    .map((teil) => {
      const gekuerzt = (teil.type === "weekday" || teil.type === "month")
        && teil.value !== lang[teil.type] && !teil.value.endsWith(".");
      return gekuerzt ? teil.value + "." : teil.value;
    })
    .join("");
}

// Datum -> "Di., 10. Nov." / "Mar. 10 nov." / "Mar. 10 nov."
function kurzesDatum(datum) {
  return gross(mitPunkten(datum, { weekday: "short", day: "numeric", month: "short" }));
}

// Datum -> "Di." / "Mar." / "Mar." (für die Tageszeilen)
function kurzerTag(datum) {
  return gross(mitPunkten(datum, { weekday: "short" }));
}

// Datum -> "Dienstag, 10. November" (zum Vorlesen)
function langesDatum(datum) {
  return datum.toLocaleDateString(text().locale, { weekday: "long", day: "numeric", month: "long" });
}

// 6) Wettercode (Zahl von Open-Meteo) -> Icon, Text und Hintergrund-Art
//    istTag = false: nachts zeigen wir den Mond statt der Sonne
function wetterBeschreibung(code, istTag = true) {
  const w = text().wetter;
  if (code == null) return { icon: null, text: w.keine, art: null };
  if (code === 0) {
    return istTag
      ? { icon: "i-sonne", text: w.klarTag, art: "sonne" }
      : { icon: "i-mond", text: w.klarNacht, art: "nacht" };
  }
  if (code <= 2) {
    return istTag
      ? { icon: "i-sonne-wolke", text: w.leicht, art: "sonne" }
      : { icon: "i-mond-wolke", text: w.leicht, art: "nacht" };
  }
  if (code === 3) return { icon: "i-wolken", text: w.bewoelkt, art: "wolken" };
  if (code <= 48) return { icon: "i-nebel", text: w.nebel, art: "nebel" };
  if (code <= 57) return { icon: "i-regen", text: w.niesel, art: "regen" };
  if (code <= 67) return { icon: "i-regen", text: w.regen, art: "regen" };
  if (code <= 77) return { icon: "i-schnee", text: w.schnee, art: "schnee" };
  if (code <= 82) return { icon: "i-regen", text: w.schauer, art: "regen" };
  if (code <= 86) return { icon: "i-schnee", text: w.schneeschauer, art: "schnee" };
  return { icon: "i-gewitter", text: w.gewitter, art: "gewitter" };
}

// 7) Kleine Helfer
// Temperatur als "12°". Fehlt der Wert, kommt "–°"
function grad(wert) {
  return wert == null ? "–°" : `${Math.round(wert)}°`;
}

// Zahl zum Vorlesen: "12". Fehlt der Wert, kommt "–"
function zahl(wert) {
  return wert == null ? "–" : `${Math.round(wert)}`;
}

// Zahl mit Einheit, z.B. "12 km/h". Fehlt der Wert, kommt "–"
function mitEinheit(wert, einheit) {
  return wert == null ? "–" : `${Math.round(wert)} ${einheit}`;
}

// Schneehöhe kommt in Metern: 0.45 -> "45 cm"
function schneeAusMetern(meter) {
  return meter == null ? "–" : mitEinheit(meter * 100, "cm");
}

// Höhe eines Ortes: "3463 m ü. M." (leer, wenn unbekannt)
function hoehenText(ort) {
  const hoehe = ort.hoehe != null ? ort.hoehe : (ort.wetter && ort.wetter.elevation);
  return hoehe == null ? "" : `${Math.round(hoehe)} ${text().meter}`;
}

// "2026-11-12" -> Datum-Objekt (mittags, damit die Zeitzone nichts verschiebt)
function datumAus(wert) {
  return new Date(wert + "T12:00");
}

// "2026-11-12T07:24" -> "07:24". Fehlt der Wert, kommt "–"
function uhrzeit(wert) {
  return wert ? wert.slice(11, 16) : "–";
}

// Das heutige Datum am Ort als "2026-11-12" (so schreibt Open-Meteo die Tage).
// Trick: Die schwedische Schreibweise ("sv-SE") ist genau Jahr-Monat-Tag.
function heuteAmOrt(wetter) {
  try {
    return new Date().toLocaleDateString("sv-SE", { timeZone: wetter.timezone });
  } catch (fehler) {
    return new Date().toLocaleDateString("sv-SE"); // unbekannte Zeitzone: unsere eigene
  }
}

// Sind die Daten von heute? Alte Daten (z.B. offline nach 2 Tagen)
// dürfen den ersten Tag nicht "Heute" nennen.
function sindVonHeute(wetter) {
  return wetter.daily.time[0] === heuteAmOrt(wetter);
}

// Einen Ort über seine id finden: Stadt, Berg oder der gesuchte Ort
function findeOrt(id) {
  if (id === SUCH_ID) return gesuchterOrt;
  return STAEDTE.find((ort) => ort.id === id)
    || BERGE.find((ort) => ort.id === id)
    || eigeneOrte.find((ort) => ort.id === id);
}

// Ist das ein eigener Ort (Favorit, nicht auf der Karte)?
function istEigenerOrt(id) {
  return typeof id === "string" && id.startsWith("fav-");
}

// Ein Icon in ein <use>-Element setzen (oder leeren)
function setzeIcon(useElement, name) {
  if (name) {
    useElement.setAttribute("href", "#" + name);
  } else {
    useElement.removeAttribute("href");
  }
}

// Ein neues Icon bauen: <svg class="ic" aria-hidden="true"><use href="#..."/></svg>
// SVG-Elemente brauchen createElementNS mit dem SVG-Namensraum
function neuesIcon(name) {
  const svgNs = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(svgNs, "svg");
  svg.setAttribute("class", "ic");
  svg.setAttribute("aria-hidden", "true");
  const use = document.createElementNS(svgNs, "use");
  setzeIcon(use, name);
  svg.append(use);
  return svg;
}

// Ein <span> mit Klasse und Text bauen
function neuesSpan(klasse, inhalt) {
  const span = document.createElement("span");
  if (klasse) span.className = klasse;
  span.textContent = inhalt;
  return span;
}

// Breite/Länge -> Punkt auf der Karte (x/y im viewBox 0 0 1000 641)
function aufKarte(lat, lon) {
  return {
    x: (lon - KARTE.lon0) * KARTE.k * KARTE.s,
    y: (KARTE.lat0 - lat) * KARTE.s,
  };
}

// 8) Meldungen: schweben über dem Panel und verschwinden nach 5 Sekunden
function zeigeMeldung(inhalt) {
  meldung.textContent = inhalt;
  clearTimeout(meldungsTimer);
  meldungsTimer = setTimeout(() => {
    meldung.textContent = "";
  }, 5000);
}

function zeigeFehler(fehler) {
  if (fehler.name === "TimeoutError") {
    // Zu lange gewartet (Timeout nach 10 Sekunden)
    zeigeMeldung(text().server);
  } else if (fehler instanceof TypeError) {
    // fetch wirft einen TypeError, wenn gar keine Verbindung möglich ist
    zeigeMeldung(text().keinInternet);
  } else if (fehler.message === "nicht-gefunden") {
    zeigeMeldung(text().nichtGefunden);
  } else {
    // z.B. kaputte Antwort vom Server
    zeigeMeldung(text().server);
  }
}

// 9) Daten aus dem Internet holen
// Eine Adresse abrufen (max. 10 Sekunden warten)
async function holeAntwort(url) {
  const antwort = await fetch(url, { signal: AbortSignal.timeout(10000) });
  if (!antwort.ok) {
    throw new Error("server");
  }
  return antwort;
}

// Wetter für eine ganze Liste von Orten in EINER Anfrage holen.
// art = "stadt" oder "berg". Berge bekommen ihre Höhe und Schneewerte.
// Die Antwort ist eine Liste, ein Eintrag pro Ort, in derselben Reihenfolge.
async function holeWetter(liste, art) {
  const breiten = liste.map((ort) => ort.lat).join(",");
  const laengen = liste.map((ort) => ort.lon).join(",");
  let url = `https://api.open-meteo.com/v1/forecast?latitude=${breiten}&longitude=${laengen}`;
  if (art === "berg") {
    // Genaue Höhe mitschicken (nur wenn wir sie für alle Orte kennen)
    if (liste.every((ort) => ort.hoehe != null)) {
      url += `&elevation=${liste.map((ort) => ort.hoehe).join(",")}`;
    }
    url += `&current=temperature_2m,apparent_temperature,wind_speed_10m,weather_code,is_day,snow_depth`
      + `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,snowfall_sum`;
  } else {
    url += `&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code,is_day`
      + `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset`;
  }
  // Stündliche Temperatur: für die Temperatur-Kurve
  url += `&hourly=temperature_2m&timezone=auto&forecast_days=5`;

  const antwort = await holeAntwort(url);
  // Kommt die Antwort aus dem Offline-Speicher? Das schreibt sw.js dazu.
  const ausCache = antwort.headers.get("X-Aus-Cache") === "ja";
  const daten = await antwort.json();
  // Bei nur einem Ort schickt Open-Meteo ein einzelnes Objekt statt einer Liste
  const ergebnis = Array.isArray(daten) ? daten : [daten];
  ergebnis.forEach((eintrag) => {
    eintrag.ausCache = ausCache;
  });
  return ergebnis;
}

// Ortsname -> Koordinaten, nur in der Schweiz (countryCode=CH),
// Name in der aktuellen Sprache
async function sucheOrtInDerSchweiz(name) {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}`
    + `&countryCode=CH&count=1&language=${sprache}`;
  const antwort = await holeAntwort(url);
  const daten = await antwort.json();
  if (!daten.results || daten.results.length === 0) {
    throw new Error("nicht-gefunden");
  }
  return daten.results[0]; // die beste Übereinstimmung
}

// Aufräumen: Früher wurde ein gesuchter Ort als "meinOrt" gespeichert.
// Den alten Eintrag im Browser löschen wir, damit nichts übrig bleibt.
function loescheAltenOrt() {
  try {
    localStorage.removeItem("meinOrt");
  } catch (fehler) {
    // Speicher blockiert: nicht schlimm
  }
}

// 9b) Favoriten: im Browser speichern (localStorage "favoriten") und wieder laden.
// Gespeichert wird eine Liste. Orte von der Karte nur mit id: { id: "zuerich" }.
// Eigene Orte mit allem, was man zum Laden braucht: id, Art, Koordinaten, Namen.
function ladeFavoriten() {
  let roh = [];
  try {
    roh = JSON.parse(localStorage.getItem("favoriten") || "[]");
  } catch (fehler) {
    return; // Speicher blockiert oder kaputt: dann eben keine Favoriten
  }
  if (!Array.isArray(roh)) return;
  roh.forEach((eintrag) => {
    if (!eintrag || typeof eintrag.id !== "string" || favoriten.includes(eintrag.id)) return;
    if (istEigenerOrt(eintrag.id)) {
      // Nur vollständige Einträge übernehmen
      const gueltig = typeof eintrag.lat === "number" && typeof eintrag.lon === "number"
        && (eintrag.art === "stadt" || eintrag.art === "berg");
      if (!gueltig) return;
      const namen = eintrag.namen && typeof eintrag.namen === "object" ? eintrag.namen : {};
      const name = namen[sprache] || Object.values(namen).find((n) => typeof n === "string") || "?";
      eigeneOrte.push({
        id: eintrag.id, art: eintrag.art, lat: eintrag.lat, lon: eintrag.lon,
        hoehe: typeof eintrag.hoehe === "number" ? eintrag.hoehe : null,
        geoId: eintrag.geoId != null ? eintrag.geoId : null,
        namen, name, wetter: null, seite: {},
      });
      favoriten.push(eintrag.id);
    } else if (findeOrt(eintrag.id)) {
      favoriten.push(eintrag.id); // Stadt oder Berg von der Karte
    }
  });
}

function speichereFavoriten() {
  const liste = favoriten.map((id) => {
    const ort = eigeneOrte.find((o) => o.id === id);
    if (!ort) return { id };
    return { id, art: ort.art, lat: ort.lat, lon: ort.lon, hoehe: ort.hoehe, geoId: ort.geoId, namen: ort.namen };
  });
  try {
    localStorage.setItem("favoriten", JSON.stringify(liste));
  } catch (fehler) {
    // Speicher blockiert: die Favoriten gelten dann nur bis zum Neuladen
  }
}

// Die Favoriten-Zeile neu bauen (nur wenn sich die Liste ändert)
function baueFavoriten() {
  favoritenListe.textContent = "";
  favoriten.forEach((id) => {
    const eintrag = document.createElement("li");
    const link = document.createElement("a");
    link.className = "favorit";
    link.href = "#" + id;
    link.dataset.id = id;
    link.append(neuesSpan("favorit-name", ""), neuesSpan("favorit-temp", "–°"));
    eintrag.append(link);
    favoritenListe.append(eintrag);
  });
  favoritenNav.hidden = favoriten.length === 0;
  fuelleFavoriten();
}

// Passen nicht alle Favoriten in die Zeile? Dann den rechten Rand ausblenden
// (zeigt: hier kann man seitlich weiter scrollen). Ganz am Ende: nicht mehr.
function pruefeFavoritenBreite() {
  const rest = favoritenListe.scrollWidth - favoritenListe.clientWidth - favoritenListe.scrollLeft;
  favoritenListe.classList.toggle("zu-lang", rest > 1);
}

// Namen, Temperaturen und "gewählt" in die Favoriten-Knöpfe schreiben
function fuelleFavoriten() {
  favoritenListe.querySelectorAll(".favorit").forEach((link) => {
    const ort = findeOrt(link.dataset.id);
    if (!ort) return;
    const name = ortName(ort);
    const temp = ort.wetter ? ort.wetter.current.temperature_2m : null;
    link.querySelector(".favorit-name").textContent = name;
    link.querySelector(".favorit-temp").textContent = grad(temp);
    const gradText = temp == null ? text().keineDaten : `${zahl(temp)} ${text().grad}`;
    link.setAttribute("aria-label", `${name}, ${gradText}`);
    if (ort.id === gewaehlteId) {
      link.setAttribute("aria-current", "true");
    } else {
      link.removeAttribute("aria-current");
    }
  });
  pruefeFavoritenBreite(); // Namen/Temperaturen können die Breite ändern
}

// Stern-Knopf passend zum gewählten Ort (gefüllt = Favorit)
function zeigeStern() {
  sternKnopf.setAttribute("aria-pressed", favoriten.includes(gewaehlteId) ? "true" : "false");
}

// Klick auf den Stern: Favorit an / aus
function wechsleFavorit() {
  const ort = findeOrt(gewaehlteId);
  if (!ort) return;
  const name = ortName(ort);

  if (ort.id === SUCH_ID) {
    // Ein gesuchter Ort wird zum eigenen Ort mit fester id (#fav-...)
    const id = ort.geoId != null ? `fav-${ort.geoId}` : `fav-${ort.lat.toFixed(3)}_${ort.lon.toFixed(3)}`;
    let eigen = eigeneOrte.find((o) => o.id === id);
    if (!eigen) {
      eigen = { ...ort, id, namen: { ...ort.namen }, laedt: false };
      eigeneOrte.push(eigen);
    } else if (ort.wetter) {
      eigen.wetter = ort.wetter;
    }
    if (!favoriten.includes(id)) favoriten.push(id);
    // Adresse ersetzen (ohne neuen Eintrag für die Zurück-Taste)
    gewaehlteId = id;
    history.replaceState(null, "", "#" + id);
    if (eigen.art === "berg") letzterBerg = id;
    else letzteStadt = id;
    ladeEigenenOrt(eigen); // macht nichts, wenn das Wetter schon da ist
    zeigeMeldung(text().favNeu(name));
  } else if (favoriten.includes(ort.id)) {
    favoriten = favoriten.filter((id) => id !== ort.id);
    if (istEigenerOrt(ort.id)) {
      // Ein eigener Ort ist jetzt wieder ein "gesuchter" Ort (#ort)
      eigeneOrte.splice(eigeneOrte.indexOf(ort), 1);
      gesuchterOrt = { ...ort, id: SUCH_ID };
      gewaehlteId = SUCH_ID;
      history.replaceState(null, "", "#" + SUCH_ID);
      if (letzteStadt === ort.id) letzteStadt = STAEDTE[0].id;
      if (letzterBerg === ort.id) letzterBerg = BERGE[0].id;
    }
    zeigeMeldung(text().favWeg(name));
  } else {
    favoriten.push(ort.id);
    zeigeMeldung(text().favNeu(name));
  }
  speichereFavoriten();
  baueFavoriten();
  zeigeStern();
}

// Das Wetter eines eigenen Ortes laden (jeder einzeln, wie bei der Suche)
async function ladeEigenenOrt(ort) {
  if (ort.wetter || ort.laedt) return;
  ort.laedt = true;
  try {
    const [wetter] = await holeWetter([ort], ort.art);
    ort.wetter = wetter;
  } catch (fehler) {
    if (gewaehlteId === ort.id) zeigeFehler(fehler);
  }
  ort.laedt = false;
  fuelleFavoriten();
  if (gewaehlteId === ort.id) {
    zeigeDetail();
    setzeHintergrund();
  }
}

// 9c) Die Temperatur-Kurve: 24 Stunden des gewählten Tages.
// Das SVG hat die Größe 100 x 100 und wird auf die Fläche gestreckt.
// x: Stunde 0 bis 23 -> 0 bis 100. y: wärmster Wert oben (22), kältester unten (72).
// Oben bleibt Platz für "3°", unten für die Uhrzeiten.
const KURVE_OBEN = 22;
const KURVE_UNTEN = 72;

function leereKurve() {
  kurveFlaeche.setAttribute("d", "");
  kurveLinie.setAttribute("d", "");
  kurveVorbei.setAttribute("d", "");
  kurveJetzt.hidden = true;
  kurveHoch.textContent = "";
  kurveTief.textContent = "";
  kurveStunden.forEach((stunde) => { stunde.hidden = false; });
  kurve.setAttribute("aria-label", text().keineDaten);
}

function zeigeKurve(ort, tagIndex) {
  const stunden = ort && ort.wetter && ort.wetter.hourly;
  const tag = ort && ort.wetter && ort.wetter.daily.time[tagIndex];
  if (!stunden || !tag) {
    leereKurve();
    return;
  }
  // Alle Stunden dieses Tages sammeln: { h: 14, t: 3.2 }
  const punkte = [];
  stunden.time.forEach((zeit, i) => {
    const wert = stunden.temperature_2m[i];
    if (zeit.startsWith(tag) && wert != null) {
      punkte.push({ h: Number(zeit.slice(11, 13)), t: wert });
    }
  });
  if (punkte.length < 2) {
    leereKurve();
    return;
  }

  // Kältester und wärmster Punkt (der erste, falls es mehrere gibt)
  let tief = punkte[0];
  let hoch = punkte[0];
  punkte.forEach((p) => {
    if (p.t < tief.t) tief = p;
    if (p.t > hoch.t) hoch = p;
  });
  const spanne = hoch.t - tief.t;
  const x = (h) => (h / 23) * 100;
  // Ganz flach (überall gleich warm): Linie in der Mitte
  const y = (t) => (spanne === 0
    ? (KURVE_OBEN + KURVE_UNTEN) / 2
    : KURVE_OBEN + (1 - (t - tief.t) / spanne) * (KURVE_UNTEN - KURVE_OBEN));
  const xy = punkte.map((p) => ({ x: x(p.h), y: y(p.t) }));
  const r = (zahlWert) => zahlWert.toFixed(2);

  // Weiche Linie: von Punkt zu Punkt eine Bézier-Kurve (Catmull-Rom).
  // Jedes Stück einzeln, damit wir es "vorbei" oder "kommt noch" zuordnen können.
  const stuecke = [];
  for (let i = 0; i < xy.length - 1; i++) {
    const p0 = xy[i - 1] || xy[i];
    const p1 = xy[i];
    const p2 = xy[i + 1];
    const p3 = xy[i + 2] || p2;
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    stuecke.push(`C${r(c1x)},${r(c1y)} ${r(c2x)},${r(c2y)} ${r(p2.x)},${r(p2.y)}`);
  }
  const start = (i) => `M${r(xy[i].x)},${r(xy[i].y)}`;
  const letzter = xy[xy.length - 1];
  kurveFlaeche.setAttribute("d", `${start(0)} ${stuecke.join(" ")} L${r(letzter.x)},100 L${r(xy[0].x)},100 Z`);

  // Heute: was schon vorbei ist, blasser zeichnen, und ein Punkt für "jetzt"
  const istHeute = tagIndex === 0 && sindVonHeute(ort.wetter);
  let teilung = 0; // ab diesem Stück ist die Linie "kommt noch"
  if (istHeute) {
    const jetztZeit = ort.wetter.current.time; // "2026-11-27T14:15"
    const jetztH = Number(jetztZeit.slice(11, 13)) + Number(jetztZeit.slice(14, 16)) / 60;
    while (teilung < punkte.length - 1 && punkte[teilung + 1].h <= jetztH) teilung++;
    // Punkt "jetzt": zwischen zwei Stunden geradlinig einschätzen
    const a = punkte[teilung];
    const b = punkte[Math.min(teilung + 1, punkte.length - 1)];
    const anteil = b.h === a.h ? 0 : Math.min(Math.max((jetztH - a.h) / (b.h - a.h), 0), 1);
    kurveJetzt.style.left = `${x(a.h + (b.h - a.h) * anteil)}%`;
    kurveJetzt.style.top = `${y(a.t + (b.t - a.t) * anteil)}%`;
    kurveJetzt.hidden = false;
  } else {
    kurveJetzt.hidden = true;
  }
  kurveVorbei.setAttribute("d", teilung > 0 ? `${start(0)} ${stuecke.slice(0, teilung).join(" ")}` : "");
  kurveLinie.setAttribute("d", `${start(teilung)} ${stuecke.slice(teilung).join(" ")}`);

  // Beschriftung: wärmster Wert über seinem Punkt, kältester darunter.
  // Am Rand nicht über die Fläche hinaus (6 % bis 94 %).
  const randFest = (prozent) => Math.min(Math.max(prozent, 6), 94);
  kurveHoch.textContent = grad(hoch.t);
  kurveHoch.style.left = `${randFest(x(hoch.h))}%`;
  kurveHoch.style.bottom = `calc(${100 - y(hoch.t)}% + 3px)`;
  if (spanne === 0) {
    kurveTief.textContent = ""; // nur ein Wert: einmal reicht
  } else {
    kurveTief.textContent = grad(tief.t);
    kurveTief.style.left = `${randFest(x(tief.h))}%`;
    kurveTief.style.top = `calc(${y(tief.t)}% + 3px)`;
  }
  // Uhrzeit-Beschriftung (06 / 12 / 18) ausblenden, wenn der kälteste Wert darüber steht
  kurveStunden.forEach((stunde) => {
    const links = parseFloat(stunde.style.left);
    stunde.hidden = spanne !== 0 && Math.abs(links - randFest(x(tief.h))) < 10;
  });

  // Vorlesen: "am kältesten 0 Grad um 06:00, am wärmsten 3 Grad um 14:00"
  const um = (h) => text().uhr(`${String(h).padStart(2, "0")}:00`);
  kurve.setAttribute("aria-label", text().kurve(zahl(tief.t), um(tief.h), zahl(hoch.t), um(hoch.h)));
}

// 10) Die Karte mit den Markern
// Für jeden Ort (Städte UND Berge) einen Link bauen:
// <a href="#zuerich">Punkt, Icon, Name, Temperatur (bei Bergen: Schnee)</a>
// Es wird immer nur die Gruppe der aktuellen Ansicht gezeigt.
function baueKarte() {
  [...STAEDTE, ...BERGE].forEach((ort) => {
    const punkt = aufKarte(ort.lat, ort.lon);
    const eintrag = document.createElement("li");
    const link = document.createElement("a");
    link.className = "marker";
    link.href = "#" + ort.id;
    link.dataset.id = ort.id;
    // Position in Prozent: so passt der Marker bei jeder Größe
    link.style.left = `${(punkt.x / KARTE_BREITE) * 100}%`;
    link.style.top = `${(punkt.y / KARTE_HOEHE) * 100}%`;

    const markerPunkt = neuesSpan("marker-punkt", "");
    markerPunkt.setAttribute("aria-hidden", "true");
    link.append(markerPunkt, neuesIcon(null), neuesSpan("marker-name", ortName(ort)), neuesSpan("marker-temp", "–°"));
    if (ort.art === "berg") {
      // "ohne" = noch kein Schnee bekannt: unsichtbar (siehe style.css)
      link.append(neuesSpan("marker-schnee ohne", "0 cm"));
    }

    eintrag.append(link);
    markerEbene.append(eintrag);
  });
  setzeSeiten();
  fuelleKarte();
}

// Namen, Temperaturen, Icons und Vorlese-Text in die Marker schreiben
function fuelleKarte() {
  markerEbene.querySelectorAll(".marker").forEach((link) => {
    const ort = findeOrt(link.dataset.id);
    const name = ortName(ort);
    const temp = link.querySelector(".marker-temp");
    const schnee = link.querySelector(".marker-schnee");
    const icon = link.querySelector(".ic use");
    link.querySelector(".marker-name").textContent = name;

    if (ort.wetter) {
      const jetzt = ort.wetter.current;
      const wetter = wetterBeschreibung(jetzt.weather_code, jetzt.is_day === 1);
      temp.textContent = grad(jetzt.temperature_2m);
      setzeIcon(icon, wetter.icon);
      // Vorlesen z.B.: "Zürich, 12 Grad, Leicht bewölkt"
      const gradText = jetzt.temperature_2m == null ? "–" : `${zahl(jetzt.temperature_2m)} ${text().grad}`;
      let vorlesen = `${name}, ${gradText}, ${wetter.text}`;
      if (schnee) {
        // Schneehöhe nur zeigen, wenn es Schnee hat (sonst wirkt "0 cm" unruhig)
        const cm = jetzt.snow_depth == null ? 0 : Math.round(jetzt.snow_depth * 100);
        schnee.textContent = `${cm} cm`;
        schnee.classList.toggle("ohne", cm === 0);
        vorlesen += `, ${text().schneehoehe} ${schneeAusMetern(jetzt.snow_depth)}`;
      }
      link.setAttribute("aria-label", vorlesen);
    } else {
      temp.textContent = "–°";
      if (schnee) {
        schnee.textContent = "0 cm";
        schnee.classList.add("ohne");
      }
      setzeIcon(icon, null);
      link.setAttribute("aria-label", `${name}, ${text().keineDaten}`);
    }
  });
  markiereKarte();
  fuelleFavoriten();
}

// Den gewählten Ort markieren (aria-current="true").
// Ist ein gesuchter Ort gewählt, ist kein Marker markiert.
function markiereKarte() {
  markerEbene.querySelectorAll(".marker").forEach((link) => {
    if (link.dataset.id === gewaehlteId) {
      link.setAttribute("aria-current", "true");
    } else {
      link.removeAttribute("aria-current");
    }
  });
}

// Schmale oder breite Karte? Danach richtet sich, wo die Beschriftungen stehen.
// Außerdem: nur die Marker der aktuellen Ansicht (Städte oder Berge) zeigen.
function setzeSeiten() {
  const groesse = buehne.clientWidth >= NAMEN_AB ? "gross" : "klein";
  landkarte.dataset.modus = groesse;
  markerEbene.querySelectorAll(".marker").forEach((link) => {
    const ort = findeOrt(link.dataset.id);
    const seite = ort.seite[groesse]; // null = in dieser Größe kein Platz
    link.dataset.seite = seite || "";
    // Das <li> um den Link ausblenden: dann ist er auch nicht mit Tab erreichbar
    link.parentElement.hidden = ort.art !== ansicht || !seite;
  });
}

// 11) Die Detailansicht
// Die 5 Tageszeilen einmal bauen (Buttons). Danach werden sie nur noch gefüllt.
function baueTage() {
  for (let i = 0; i < 5; i++) {
    const eintrag = document.createElement("li");
    const knopf = document.createElement("button");
    knopf.type = "button";
    knopf.className = "tag";
    knopf.setAttribute("aria-pressed", "false");
    knopf.addEventListener("click", () => waehleTag(i));

    // Balken mit kleiner Schnee-Angabe darüber (nur bei Bergen gefüllt)
    const balken = neuesSpan("balken", "");
    balken.setAttribute("aria-hidden", "true");
    balken.append(neuesSpan("balken-fuellung", ""), neuesSpan("tag-schnee leise", ""));

    knopf.append(
      neuesSpan("tag-name", "–"),
      neuesIcon(null),
      neuesSpan("tag-tief leise", "–°"),
      balken,
      neuesSpan("tag-hoch", "–°")
    );
    eintrag.append(knopf);
    tageListe.append(eintrag);
  }
}

// Die 5 Tageszeilen mit Werten füllen (oder Platzhalter zeigen)
function fuelleTage(tage, ort) {
  const t = text();
  const knoepfe = tageListe.querySelectorAll(".tag");
  const istBerg = ort.art === "berg";
  // Alte Daten (aus dem Speicher): der erste Tag heißt dann nicht "Heute"
  const aktuell = !ort.wetter || sindVonHeute(ort.wetter);

  // Kältester und wärmster Wert der 5 Tage: daran messen wir die Balken.
  // Fehlende Werte (null) zählen nicht mit.
  let min = 0;
  let max = 1;
  if (tage) {
    const tiefs = tage.temperature_2m_min.filter((wert) => wert != null);
    const hochs = tage.temperature_2m_max.filter((wert) => wert != null);
    if (tiefs.length && hochs.length) {
      min = Math.min(...tiefs);
      max = Math.max(...hochs);
    }
  }
  const spanne = max - min || 1; // nie durch 0 teilen

  knoepfe.forEach((knopf, i) => {
    const fuellung = knopf.querySelector(".balken-fuellung");
    const schnee = knopf.querySelector(".tag-schnee");
    const icon = knopf.querySelector(".ic use");

    // Keine Daten: Platzhalter, Knopf nicht klickbar
    if (!tage || !tage.time[i]) {
      knopf.querySelector(".tag-name").textContent = i === 0 && aktuell ? t.heute : "–";
      knopf.querySelector(".tag-tief").textContent = "–°";
      knopf.querySelector(".tag-hoch").textContent = "–°";
      schnee.textContent = "";
      setzeIcon(icon, null);
      fuellung.hidden = true;
      knopf.disabled = true;
      knopf.setAttribute("aria-pressed", "false");
      knopf.removeAttribute("aria-label");
      return;
    }

    const datum = datumAus(tage.time[i]);
    const tief = tage.temperature_2m_min[i];
    const hoch = tage.temperature_2m_max[i];
    const wetter = wetterBeschreibung(tage.weather_code[i], true);

    const istHeute = i === 0 && aktuell;
    knopf.querySelector(".tag-name").textContent = istHeute ? t.heute : kurzerTag(datum);
    knopf.querySelector(".tag-tief").textContent = grad(tief);
    knopf.querySelector(".tag-hoch").textContent = grad(hoch);
    setzeIcon(icon, wetter.icon);

    // Berge: Neuschnee des Tages, z.B. "12 cm". Nur zeigen, wenn mehr als 0 cm.
    // (Die Angabe steht frei über dem Balken, darum springt dabei nichts.)
    const cm = istBerg && tage.snowfall_sum && tage.snowfall_sum[i] != null ? Math.round(tage.snowfall_sum[i]) : 0;
    const neuschnee = cm > 0 ? `${cm} cm` : "";
    schnee.textContent = neuschnee;

    // Balken: links = wie weit der Tiefstwert vom kältesten Wert weg ist (in %).
    // Höchstens "100 % - 4px", damit der Balken nie aus der Spur ragt.
    if (tief == null || hoch == null) {
      fuellung.hidden = true;
    } else {
      fuellung.hidden = false;
      fuellung.style.left = `min(${((tief - min) / spanne) * 100}%, calc(100% - 4px))`;
      fuellung.style.width = `${((hoch - tief) / spanne) * 100}%`;
    }

    knopf.disabled = false;
    knopf.setAttribute("aria-pressed", i === gewaehlterTag ? "true" : "false");
    // Vorlesen z.B.: "Heute, Mittwoch, 12. November: Regen, 14 bis 8 Grad"
    const tagName = istHeute ? `${t.heuteLang}, ${langesDatum(datum)}` : langesDatum(datum);
    let vorlesen = `${tagName}: ${wetter.text}, ${t.spanne(zahl(hoch), zahl(tief))}`;
    if (istBerg && tage.snowfall_sum) vorlesen += `, ${t.neuschnee} ${mitEinheit(tage.snowfall_sum[i], "cm")}`;
    knopf.setAttribute("aria-label", vorlesen);
  });
}

// Ein Teil der Detail-Zeile, z.B. "Wind" (leise) + "12 km/h"
function detailTeil(beschriftung, wert) {
  const teil = neuesSpan("detail-teil", "");
  teil.append(neuesSpan("leise", beschriftung + " "), wert);
  return teil;
}

// Sonnenaufgang und -untergang: "↑07:24 ↓16:58" (Pfeile nur für die Augen)
function sonnenTeil(tage, index) {
  const teil = neuesSpan("detail-teil", "");
  const auf = neuesSpan("leise", "↑");
  const ab = neuesSpan("leise", "↓");
  auf.setAttribute("aria-hidden", "true");
  ab.setAttribute("aria-hidden", "true");
  teil.append(
    auf, neuesSpan("nur-vorlesen", text().sonnenauf + " "), uhrzeit(tage.sunrise[index]), " ",
    ab, neuesSpan("nur-vorlesen", text().sonnenunter + " "), uhrzeit(tage.sunset[index])
  );
  return teil;
}

// Die Teile mit " · " dazwischen in die Detail-Zeile schreiben
function zeigeDetails(teile) {
  detailsZeile.textContent = "";
  teile.forEach((teil, i) => {
    if (i > 0) {
      const trenner = neuesSpan("trenner", " · ");
      trenner.setAttribute("aria-hidden", "true");
      detailsZeile.append(trenner);
    }
    detailsZeile.append(teil);
  });
}

// "Offline · Stand 14:05" im Kopf zeigen, wenn die Daten aus dem Speicher kommen.
// Sind sie nicht von heute: mit Datum, z.B. "Offline · Stand 8. Nov., 14:05".
function zeigeOfflineHinweis(wetter) {
  if (wetter && wetter.ausCache) {
    const t = text();
    const zeit = t.uhr(uhrzeit(wetter.current.time));
    let datum = "";
    if (!sindVonHeute(wetter)) {
      datum = mitPunkten(datumAus(wetter.current.time.slice(0, 10)), { day: "numeric", month: "short" });
    }
    offlineHinweis.textContent = t.offline(zeit, datum);
    offlineHinweis.hidden = false;
  } else {
    offlineHinweis.hidden = true;
  }
}

// Die ganze Detailansicht für den gewählten Ort und den gewählten Tag füllen
function zeigeDetail() {
  const t = text();
  const ort = findeOrt(gewaehlteId);
  const name = ortName(ort);
  const istBerg = ort.art === "berg";
  ueberschriftName.textContent = name;
  ueberschriftName.title = name; // voller Name beim Drüberfahren, falls gekürzt
  document.title = `${name} – ${t.titel}`;
  zeigeOfflineHinweis(ort.wetter);
  zeigeStern();
  zeigeKurve(ort, gewaehlterTag); // ohne Daten: leere Kurve in gleicher Höhe

  // Noch keine Daten (lädt noch oder Fehler): Platzhalter in gleicher Höhe
  if (!ort.wetter) {
    // Bei Bergen kennen wir die Höhe schon vorher
    ueberschriftZusatz.textContent = istBerg && hoehenText(ort) ? `· ${hoehenText(ort)}` : "";
    temperatur.textContent = "–°";
    temperaturTief.textContent = "";
    setzeIcon(wetterIcon, null);
    beschreibung.textContent = "–";
    detailsZeile.textContent = "–";
    fuelleTage(null, ort);
    return;
  }

  const tage = ort.wetter.daily;
  const i = gewaehlterTag;

  if (i === 0) {
    // Heute: das aktuelle Wetter
    const jetzt = ort.wetter.current;
    const wetter = wetterBeschreibung(jetzt.weather_code, jetzt.is_day === 1);
    const hoch = tage.temperature_2m_max[0];
    const tief = tage.temperature_2m_min[0];
    // Berge: Höhe neben dem Namen. Städte: nichts.
    // Alte Daten (nicht von heute): stattdessen das Datum, damit klar ist, wann.
    if (!sindVonHeute(ort.wetter)) {
      ueberschriftZusatz.textContent = `· ${kurzesDatum(datumAus(tage.time[0]))}`;
    } else {
      ueberschriftZusatz.textContent = istBerg && hoehenText(ort) ? `· ${hoehenText(ort)}` : "";
    }
    temperatur.textContent = grad(jetzt.temperature_2m);
    temperaturTief.textContent = "";
    setzeIcon(wetterIcon, wetter.icon);

    // "Leicht bewölkt · H 14° T 6°" (für Screenreader ausgeschrieben)
    beschreibung.textContent = "";
    const kurz = neuesSpan("", ` · ${t.hoch} ${grad(hoch)} ${t.tief} ${grad(tief)}`);
    kurz.setAttribute("aria-hidden", "true");
    beschreibung.append(
      wetter.text,
      kurz,
      neuesSpan("nur-vorlesen", `, ${t.hochLang} ${grad(hoch)}, ${t.tiefLang} ${grad(tief)}`)
    );

    if (istBerg) {
      zeigeDetails([
        detailTeil(t.schneehoehe, schneeAusMetern(jetzt.snow_depth)),
        detailTeil(t.neuschnee, mitEinheit(tage.snowfall_sum[0], "cm")),
        detailTeil(t.wind, mitEinheit(jetzt.wind_speed_10m, "km/h")),
      ]);
    } else {
      zeigeDetails([
        detailTeil(t.gefuehlt, grad(jetzt.apparent_temperature)),
        detailTeil(t.wind, mitEinheit(jetzt.wind_speed_10m, "km/h")),
        detailTeil(t.feuchte, mitEinheit(jetzt.relative_humidity_2m, "%")),
        sonnenTeil(tage, 0),
      ]);
    }
  } else {
    // Ein späterer Tag: Höchst- / Tiefstwert und Regen-Wahrscheinlichkeit
    const wetter = wetterBeschreibung(tage.weather_code[i], true);
    ueberschriftZusatz.textContent = `· ${kurzesDatum(datumAus(tage.time[i]))}`;
    temperatur.textContent = grad(tage.temperature_2m_max[i]);
    temperaturTief.textContent = `/ ${grad(tage.temperature_2m_min[i])}`;
    setzeIcon(wetterIcon, wetter.icon);
    beschreibung.textContent = wetter.text;

    if (istBerg) {
      const teile = [detailTeil(t.neuschnee, mitEinheit(tage.snowfall_sum[i], "cm"))];
      if (hoehenText(ort)) teile.push(neuesSpan("detail-teil", hoehenText(ort)));
      teile.push(detailTeil(t.regen, mitEinheit(tage.precipitation_probability_max[i], "%")));
      zeigeDetails(teile);
    } else {
      zeigeDetails([
        detailTeil(t.regen, mitEinheit(tage.precipitation_probability_max[i], "%")),
        sonnenTeil(tage, i),
      ]);
    }
  }

  fuelleTage(tage, ort);
}

// 12) Hintergrund passend zum angezeigten Wetter (body[data-wetter])
function setzeHintergrund() {
  const ort = findeOrt(gewaehlteId);
  let wetter = null;
  if (ort.wetter) {
    if (gewaehlterTag === 0) {
      const jetzt = ort.wetter.current;
      wetter = wetterBeschreibung(jetzt.weather_code, jetzt.is_day === 1);
    } else {
      wetter = wetterBeschreibung(ort.wetter.daily.weather_code[gewaehlterTag], true);
    }
  }
  if (wetter && wetter.art) {
    document.body.setAttribute("data-wetter", wetter.art);
  } else {
    document.body.removeAttribute("data-wetter"); // ruhiger Standard-Verlauf
  }
}

// Karte, Detail und Hintergrund auf den aktuellen Stand bringen
function aktualisiereAlles() {
  markiereKarte();
  fuelleFavoriten();
  zeigeDetail();
  setzeHintergrund();
}

// 13) Ort wählen – gesteuert über die Adresse (#zuerich, #berg-zermatt, #ort).
//     So funktionieren Links und die Zurück-Taste, auch zwischen Städten und Bergen.
// Die id aus der Adresse lesen. Kaputte Adressen (z.B. "#%E0") ergeben "".
function leseAdresse() {
  try {
    return decodeURIComponent(location.hash.slice(1));
  } catch (fehler) {
    return ""; // wie eine unbekannte Adresse behandeln
  }
}

function zeigeGewaehltenOrt() {
  // Unbekannt oder leer (oder #ort ohne Suchergebnis, z.B. nach Neuladen): Zürich
  const ort = findeOrt(leseAdresse()) || STAEDTE[0];
  gewaehlteId = ort.id;
  gewaehlterTag = 0; // ein neuer Ort beginnt immer mit "Heute"
  // Stadt oder Berg? Danach richtet sich die Karte.
  ansicht = ort.art;
  if (ort.id !== SUCH_ID) {
    if (ort.art === "berg") letzterBerg = ort.id;
    else letzteStadt = ort.id;
  }
  zeigeAnsicht();
  aktualisiereAlles();
  // Daten der Gruppe laden, falls noch nicht da (Berge erst beim ersten Mal)
  ladeGruppe(ansicht);
  if (istEigenerOrt(ort.id)) ladeEigenenOrt(ort);
  // Der Fokus bleibt, wo er ist (z.B. auf dem angeklickten Marker)
}

// Einen Ort öffnen. Steht er schon in der Adresse, gibt es kein
// "hashchange"-Ereignis, dann zeigen wir ihn direkt an.
function oeffne(id) {
  if (location.hash === "#" + id) {
    zeigeGewaehltenOrt();
  } else {
    location.hash = id;
  }
}

// 14) Einen Tag auswählen (0 = heute)
function waehleTag(index) {
  gewaehlterTag = index;
  zeigeDetail();
  setzeHintergrund();
}

// 15) Ansicht wechseln: Städte oder Berge
// Der Knopf ändert nur die Adresse. So geht die Zurück-Taste zur vorherigen Ansicht.
function wechsleAnsicht(neu) {
  if (neu === ansicht) return;
  oeffne(neu === "berg" ? letzterBerg : letzteStadt);
}

// Knöpfe "Städte / Berge" und Karte zur aktuellen Ansicht passend zeigen
function zeigeAnsicht() {
  ansichtKnoepfe.forEach((knopf) => {
    knopf.setAttribute("aria-pressed", knopf.dataset.ansicht === ansicht ? "true" : "false");
  });
  landkarte.setAttribute("aria-label", ansicht === "berg" ? text().karteBerg : text().karteStadt);
  setzeSeiten();
  zeigeNochmalKnopf();
}

// "Erneut versuchen" nur zeigen, wenn die Gruppe der aktuellen Ansicht fehlt
function zeigeNochmalKnopf() {
  nochmalKnopf.hidden = !fehlerBei[ansicht];
  nochmalKnopf.disabled = laedtGerade[ansicht];
}

// 16) Sprache wechseln: alles neu beschriften (ohne neue Anfrage ans Internet)
// Text eines Text-Knopfs setzen. "data-fett" hält Platz für die fette Schrift frei,
// damit nichts springt, wenn der Knopf aktiv (fett) wird.
function setzeKnopfText(knopf, inhalt) {
  knopf.textContent = inhalt;
  knopf.dataset.fett = inhalt;
}

// Alle festen Texte der Seite in der aktuellen Sprache setzen
function beschrifteSeite() {
  const t = text();
  document.documentElement.lang = sprache;
  // data-text="schluessel": der sichtbare Text
  document.querySelectorAll("[data-text]").forEach((element) => {
    if (element.classList.contains("text-knopf")) {
      setzeKnopfText(element, t[element.dataset.text]);
    } else {
      element.textContent = t[element.dataset.text];
    }
  });
  // data-text-label="schluessel": das unsichtbare aria-label
  document.querySelectorAll("[data-text-label]").forEach((element) => {
    element.setAttribute("aria-label", t[element.dataset.textLabel]);
  });
  eingabe.placeholder = t.platzhalter;
  assiEingabe.placeholder = t.assiPlatzhalter;
  heuteDatum.textContent = kurzesDatum(new Date());
  sprachKnoepfe.forEach((knopf) => {
    knopf.setAttribute("aria-pressed", knopf.dataset.sprache === sprache ? "true" : "false");
  });
}

function setzeSprache(neu) {
  if (neu === sprache) return;
  sprache = neu;
  try {
    localStorage.setItem("sprache", neu);
  } catch (fehler) {
    // Speicher blockiert: die Wahl gilt dann nur bis zum Neuladen
  }
  schliesseVorschlaege(); // Vorschläge sind noch in der alten Sprache
  if (gesuchterOrt) holeSuchNamen(gesuchterOrt);
  eigeneOrte.forEach(holeSuchNamen);
  beschrifteSeite();
  zeigeAnsicht();
  fuelleKarte();
  zeigeDetail();
  zeigeAssistentStart(); // Begrüssung und Beispiele in der neuen Sprache (nur wenn noch leer)
  // Eine offene Meldung ist noch in der alten Sprache: weg damit
  meldung.textContent = "";
}

// Den Namen des gesuchten Ortes in der neuen Sprache holen (z.B. Genf -> Genève).
// Einmal geholte Namen merken wir uns. Offline bleibt einfach der alte Name stehen.
// Gilt für den gesuchten Ort und für eigene Orte (Favoriten).
async function holeSuchNamen(ort) {
  const sp = sprache;
  if (ort.namen[sp]) {
    ort.name = ort.namen[sp];
    return;
  }
  if (!ort.geoId) return;
  try {
    const antwort = await holeAntwort(`https://geocoding-api.open-meteo.com/v1/get?id=${ort.geoId}&language=${sp}`);
    const daten = await antwort.json();
    if (!daten.name) return;
    ort.namen[sp] = daten.name;
  } catch (fehler) {
    return; // kein Netz: alter Name bleibt
  }
  // Inzwischen eine andere Sprache? Dann nichts ändern.
  if (sprache !== sp) return;
  ort.name = ort.namen[sp];
  if (eigeneOrte.includes(ort)) speichereFavoriten(); // den neuen Namen merken
  fuelleFavoriten();
  if (gewaehlteId === ort.id && findeOrt(ort.id) === ort) zeigeDetail();
}

// 17) Suche: nur Orte in der Schweiz.
// Ist der gefundene Ort einer von unseren? (fast gleiche Koordinaten, < 0.02°)
function istGleicherOrt(ort, treffer) {
  return Math.abs(ort.lat - treffer.latitude) < 0.02 && Math.abs(ort.lon - treffer.longitude) < 0.02;
}

// Während der Suche die Lupe blass machen (und wieder normal)
function setzeSucht(aktiv) {
  formular.classList.toggle("sucht", aktiv);
  if (aktiv) {
    formular.setAttribute("aria-busy", "true");
  } else {
    formular.removeAttribute("aria-busy");
  }
}

// eingegeben = der Text aus dem Feld. vorgabe = ein schon gewählter Vorschlag
// (dann muss der Ort nicht mehr gesucht werden).
async function suche(eingegeben, vorgabe = null) {
  anfrageNummer++;                 // neue Anfrage = neue Nummer
  const nummer = anfrageNummer;    // die merken wir uns für diese Suche
  const art = ansicht;             // Städte-Ansicht sucht Städte, Berge-Ansicht Berge
  setzeSucht(true);

  // a) Nur das Laden steht im "try". Fehler hier = Netz oder Server.
  let treffer;
  let bekannt;
  let wetter = null;
  try {
    treffer = vorgabe || await sucheOrtInDerSchweiz(eingegeben);
    const liste = art === "berg" ? BERGE : STAEDTE;
    // Auf der Karte? Oder schon ein eigener Ort (Favorit)?
    bekannt = liste.find((ort) => istGleicherOrt(ort, treffer))
      || eigeneOrte.find((ort) => ort.art === art && (ort.geoId === treffer.id || istGleicherOrt(ort, treffer)));
    if (!bekannt && nummer === anfrageNummer) {
      // Anderer Ort: sein Wetter einzeln laden (gleiche Werte wie die Karte)
      [wetter] = await holeWetter([{ lat: treffer.latitude, lon: treffer.longitude, hoehe: treffer.elevation }], art);
    }
  } catch (fehler) {
    if (nummer === anfrageNummer) {
      setzeSucht(false);
      zeigeFehler(fehler);
    }
    return;
  }
  if (nummer !== anfrageNummer) return; // veraltet: ignorieren
  setzeSucht(false);

  // b) Danach zeichnen (ein Fehler hier ist ein Programmfehler, keine Netz-Meldung)
  eingabe.value = "";
  meldung.textContent = ""; // eine alte Meldung (z.B. "Ort nicht gefunden.") gilt nicht mehr
  if (bekannt) {
    // Einer unserer Orte: einfach diesen wählen
    oeffne(bekannt.id);
  } else {
    // Anderer Ort: nur in der Detailansicht zeigen, NICHT auf der Karte
    // geoId + namen: damit der Name beim Sprachwechsel übersetzt werden kann
    gesuchterOrt = {
      id: SUCH_ID, art, name: treffer.name, lat: treffer.latitude, lon: treffer.longitude,
      hoehe: treffer.elevation, wetter, seite: {}, geoId: treffer.id, namen: { [sprache]: treffer.name },
    };
    oeffne(SUCH_ID);
  }
  // Fokus auf den Namen: der Screenreader liest vor, was jetzt gezeigt wird
  ueberschrift.focus({ preventScroll: true });
}

// 17b) Vorschläge beim Tippen: "Kais" -> Kaisten 5082 Aargau, Kaiseraugst 4303 ...
// Ab 3 Zeichen (Open-Meteo findet mit 2 Zeichen nur exakte Namen).
// Man kann auch eine PLZ tippen, z.B. "5082".
const VORSCHLAG_AB = 3;
const VORSCHLAG_MAX = 6;
let vorschlaege = [];      // die Treffer, die gerade in der Liste stehen
let markiert = -1;         // mit den Pfeiltasten markierter Vorschlag (-1 = keiner)
let vorschlagTimer = null;
let vorschlagNummer = 0;   // wie bei der Suche: alte Antworten ignorieren

// "Kanton Aargau" / "Canton d'Argovie" / "Cantone Argovia" -> "Aargau" / "Argovie" / "Argovia"
function kurzerKanton(admin1) {
  if (!admin1) return "";
  return admin1.replace(/^(Kanton|Canton|Cantone)\s+(de\s+|du\s+|des\s+|d['’]|di\s+|del\s+|dei\s+|della\s+|dello\s+|dell['’])?/i, "");
}

// Postleitzahl für die Liste. Hat ein Ort viele (Zürich: 35), zeigen wir den Bereich.
// Wurde eine PLZ getippt, die dazugehört, zeigen wir genau diese.
function plzText(treffer, eingegeben) {
  const plzListe = (treffer.postcodes || []).filter((plz) => /^\d{4}$/.test(plz)).sort();
  if (plzListe.length === 0) return "";
  if (plzListe.includes(eingegeben)) return eingegeben;
  if (plzListe.length === 1) return plzListe[0];
  return `${plzListe[0]}–${plzListe[plzListe.length - 1]}`;
}

// Mehrere Orte zum getippten Text holen (nur Schweiz, in der aktuellen Sprache)
async function holeVorschlaege(eingegeben) {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(eingegeben)}`
    + `&countryCode=CH&count=12&language=${sprache}`;
  const antwort = await holeAntwort(url);
  const daten = await antwort.json();
  let liste = daten.results || [];
  // Städte-Ansicht: nur bewohnte Orte (Dörfer, Städte). Berge-Ansicht: auch Gipfel und Pässe.
  if (ansicht === "stadt") {
    liste = liste.filter((treffer) => (treffer.feature_code || "").startsWith("PPL"));
  }
  return liste.slice(0, VORSCHLAG_MAX);
}

function schliesseVorschlaege() {
  clearTimeout(vorschlagTimer);
  vorschlagNummer++; // eine noch laufende Anfrage gilt nicht mehr
  vorschlaege = [];
  markiert = -1;
  vorschlagListe.textContent = "";
  vorschlagListe.hidden = true;
  eingabe.setAttribute("aria-expanded", "false");
  eingabe.removeAttribute("aria-activedescendant");
}

// Die Liste zeichnen. Der getippte Anfang wird fett: "**Kais**ten".
function zeigeVorschlaege(liste, eingegeben) {
  vorschlaege = liste;
  markiert = -1;
  vorschlagListe.textContent = "";
  eingabe.removeAttribute("aria-activedescendant");
  if (liste.length === 0) {
    vorschlagListe.hidden = true;
    eingabe.setAttribute("aria-expanded", "false");
    return;
  }
  liste.forEach((treffer, i) => {
    const eintrag = document.createElement("li");
    eintrag.id = `vorschlag-${i}`;
    eintrag.className = "vorschlag";
    eintrag.setAttribute("role", "option");
    eintrag.setAttribute("aria-selected", "false");

    const name = neuesSpan("vorschlag-name", "");
    const gleich = treffer.name.toLowerCase().startsWith(eingegeben.toLowerCase());
    if (gleich) {
      const fett = document.createElement("strong");
      fett.textContent = treffer.name.slice(0, eingegeben.length);
      name.append(fett, treffer.name.slice(eingegeben.length));
    } else {
      name.textContent = treffer.name;
    }
    const plz = plzText(treffer, eingegeben);
    const kanton = kurzerKanton(treffer.admin1);
    eintrag.append(name, neuesSpan("vorschlag-plz", plz), neuesSpan("vorschlag-kanton", kanton));
    // Vorlesen: "Kaisten, PLZ 5082, Aargau"
    eintrag.setAttribute("aria-label", [treffer.name, plz && `${text().plz} ${plz}`, kanton].filter(Boolean).join(", "));

    // mousedown statt click: so verliert das Eingabefeld den Fokus nicht
    eintrag.addEventListener("mousedown", (event) => {
      event.preventDefault();
      waehleVorschlag(i);
    });
    vorschlagListe.append(eintrag);
  });
  vorschlagListe.hidden = false;
  eingabe.setAttribute("aria-expanded", "true");
}

// Mit den Pfeiltasten einen Vorschlag markieren
function markiereVorschlag(index) {
  const eintraege = vorschlagListe.querySelectorAll(".vorschlag");
  markiert = index;
  eintraege.forEach((eintrag, i) => {
    eintrag.setAttribute("aria-selected", i === index ? "true" : "false");
  });
  if (index >= 0) {
    eingabe.setAttribute("aria-activedescendant", eintraege[index].id);
    eintraege[index].scrollIntoView({ block: "nearest" });
  } else {
    eingabe.removeAttribute("aria-activedescendant");
  }
}

// Einen Vorschlag öffnen: wie eine Suche, nur ohne nochmal zu suchen
function waehleVorschlag(index) {
  const treffer = vorschlaege[index];
  if (!treffer) return;
  schliesseVorschlaege();
  suche(treffer.name, treffer);
}

// Beim Tippen: kurz warten (250 ms), dann Vorschläge holen.
// So schicken wir nicht bei jedem Buchstaben eine Anfrage.
eingabe.addEventListener("input", () => {
  const eingegeben = eingabe.value.trim();
  clearTimeout(vorschlagTimer);
  if (eingegeben.length < VORSCHLAG_AB) {
    schliesseVorschlaege();
    return;
  }
  vorschlagTimer = setTimeout(async () => {
    vorschlagNummer++;
    const nummer = vorschlagNummer;
    let liste;
    try {
      liste = await holeVorschlaege(eingegeben);
    } catch (fehler) {
      return; // still: Enter / Lupe zeigt dann die richtige Fehlermeldung
    }
    // Inzwischen weitergetippt oder geschlossen? Dann nichts zeigen.
    if (nummer !== vorschlagNummer || eingabe.value.trim() !== eingegeben) return;
    zeigeVorschlaege(liste, eingegeben);
  }, 250);
});

// Tastatur: Pfeil runter/hoch = markieren, Enter = öffnen, Escape = Liste zu
eingabe.addEventListener("keydown", (event) => {
  if (vorschlagListe.hidden) return;
  const anzahl = vorschlaege.length;
  if (event.key === "ArrowDown") {
    event.preventDefault();
    markiereVorschlag((markiert + 1) % anzahl);
  } else if (event.key === "ArrowUp") {
    event.preventDefault();
    markiereVorschlag(markiert <= 0 ? anzahl - 1 : markiert - 1);
  } else if (event.key === "Enter" && markiert >= 0) {
    event.preventDefault(); // nicht das Formular abschicken
    waehleVorschlag(markiert);
  } else if (event.key === "Escape") {
    event.preventDefault();
    schliesseVorschlaege();
  }
});

// Feld verlassen (z.B. Klick auf die Karte): Liste zu
eingabe.addEventListener("blur", schliesseVorschlaege);

// Enter oder Klick auf die Lupe
formular.addEventListener("submit", (event) => {
  event.preventDefault(); // verhindert, dass die Seite neu lädt
  schliesseVorschlaege(); // ohne gewählten Vorschlag: der beste Treffer
  const eingegeben = eingabe.value.trim();
  if (eingegeben === "") {
    anfrageNummer++; // laufende ältere Suchen verwerfen
    setzeSucht(false);
    zeigeMeldung(text().leer);
    return;
  }
  suche(eingegeben);
});

// 18) Laden: alle Orte einer Gruppe (Städte oder Berge) in EINER Anfrage.
// Städte beim Start, Berge erst beim ersten Wechsel in die Berge-Ansicht.
async function ladeGruppe(art) {
  const liste = art === "berg" ? BERGE : STAEDTE;
  if (laedtGerade[art] || liste[0].wetter) return; // lädt schon oder ist schon da
  laedtGerade[art] = true;
  // Hatte "Erneut versuchen" den Fokus? Dann setzen wir ihn danach sinnvoll.
  const knopfHatteFokus = document.activeElement === nochmalKnopf;
  zeigeNochmalKnopf(); // während des Ladens nicht nochmal drückbar

  // a) Nur das Laden steht im "try"
  let daten;
  try {
    daten = await holeWetter(liste, art);
  } catch (fehler) {
    laedtGerade[art] = false;
    fehlerBei[art] = true;
    // Platzhalter bleiben stehen. Meldung zeigen, wenn diese Gruppe gerade sichtbar ist.
    if (art === ansicht) zeigeFehler(fehler);
    zeigeNochmalKnopf();
    if (knopfHatteFokus && !nochmalKnopf.hidden) nochmalKnopf.focus();
    return;
  }
  laedtGerade[art] = false;
  fehlerBei[art] = false;

  // b) Danach zeichnen
  liste.forEach((ort, i) => {
    ort.wetter = daten[i] || null; // jede Antwort gehört zum Ort an derselben Stelle
  });
  meldung.textContent = ""; // eine alte Fehlermeldung gilt nicht mehr
  zeigeNochmalKnopf();
  fuelleKarte();
  zeigeDetail();
  setzeHintergrund();
  // Der Knopf ist jetzt weg: Fokus auf den Marker des gewählten Ortes
  if (knopfHatteFokus && nochmalKnopf.hidden) {
    const marker = markerEbene.querySelector('[aria-current="true"]');
    if (marker) marker.focus();
  }
}

// Das Internet ist zurück: Daten, die aus dem Speicher kamen, still neu laden.
// Klappt es, verschwindet der Offline-Hinweis. Klappt es nicht, bleibt alles, wie es ist.
async function ladeStillNeu() {
  for (const art of ["stadt", "berg"]) {
    const liste = art === "berg" ? BERGE : STAEDTE;
    if (laedtGerade[art] || !liste[0].wetter || !liste[0].wetter.ausCache) continue;
    laedtGerade[art] = true;
    try {
      const daten = await holeWetter(liste, art);
      if (!daten[0].ausCache) {
        liste.forEach((ort, i) => {
          ort.wetter = daten[i] || null;
        });
      }
    } catch (fehler) {
      // still: die alten Daten bleiben
    }
    laedtGerade[art] = false;
  }
  // Auch der gesuchte Ort und die eigenen Orte (Favoriten)
  for (const ort of [gesuchterOrt, ...eigeneOrte]) {
    if (!ort || !ort.wetter || !ort.wetter.ausCache) continue;
    try {
      const [wetter] = await holeWetter([ort], ort.art);
      if (!wetter.ausCache) ort.wetter = wetter;
    } catch (fehler) {
      // still
    }
  }
  fuelleKarte();
  zeigeDetail();
  setzeHintergrund();
}

// 19) Offline-App: den Service Worker (sw.js) anmelden.
// Nicht bei file:// (dort gibt es keine Service Worker).
function starteOfflineApp() {
  if (!("serviceWorker" in navigator) || location.protocol === "file:") return;
  // Beim allerersten Besuch steuert sw.js die Seite noch nicht. Sobald er
  // übernimmt, laden wir die Wetterdaten einmal still nach: dann liegen sie
  // im Offline-Speicher bereit.
  // Lief die Seite schon mit einem älteren sw.js, ist eine neue Version da:
  // dann dezent "Neue Version · Neu laden" anbieten (schwebt, nimmt keinen Platz ein).
  const warSchonDa = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (warSchonDa) {
      updateKnopf.hidden = false;
      return;
    }
    holeWetter(STAEDTE, "stadt").catch(() => {});
    if (BERGE[0].wetter) holeWetter(BERGE, "berg").catch(() => {});
  }, { once: true });
  // Relativer Pfad: funktioniert auch unter einem Unterordner (GitHub Pages)
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").catch(() => {
      // Kein Service Worker möglich: die App läuft trotzdem, nur nicht offline
    });
  });
}

// 19b) KI-Ski-Assistent (Chat)
// Der Chat fragt unseren Cloudflare Worker. Der Worker hält den geheimen
// API-Schlüssel und lässt Claude mit Tools Skigebiete vergleichen.
// Der Browser bekommt die Antwort Stück für Stück (Server-Sent Events):
//   status { schritt }       -> "Denkt nach …"
//   tool { id, name, eingabe } -> ein neuer Schritt in der Liste
//   tool_fertig { id, ok }   -> Häkchen am Schritt
//   answer { text }          -> die Antwort (Gebiete als [[berg-laax]])
//   error { code }           -> verständliche Fehlermeldung
//   done                     -> fertig
//
// Adresse des Workers. Leer = der Assistent ist ausgeschaltet (Knopf versteckt).
// Nach dem Deploy hier die Adresse eintragen, z.B. "https://wetter-ski-assistent.<name>.workers.dev".
const ASSISTENT_URL = "https://wetter-ski-assistent.wetter-ski-assistent.workers.dev";
// Nur zum Entwickeln auf dem eigenen Computer: localStorage "assistentUrl" (z.B. http://localhost:8787)
function assistentAdresse() {
  if (location.hostname === "localhost" || location.hostname === "127.0.0.1") {
    try {
      const lokal = localStorage.getItem("assistentUrl");
      if (lokal && /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(lokal)) return lokal;
    } catch (fehler) {
      // Speicher blockiert: dann die feste Adresse
    }
  }
  return ASSISTENT_URL;
}

const assiKnopf = document.getElementById("assistent-knopf");
const assiFenster = document.getElementById("assistent");
const assiZu = document.getElementById("assistent-zu");
const assiVerlauf = document.getElementById("assistent-verlauf");
const assiFormular = document.getElementById("assistent-formular");
const assiEingabe = document.getElementById("assistent-eingabe");
const assiSenden = document.getElementById("assistent-senden");
const ASSI_MAX_ZEICHEN = 500;
const ASSI_MAX_VERLAUF = 6;      // so viele Nachrichten (Text) schicken wir als Gedächtnis mit
let assiGespraech = [];          // [{ rolle: "user"|"assistant", text }]
let assiLaeuft = false;

function oeffneAssistent() {
  assiFenster.hidden = false;
  assiKnopf.setAttribute("aria-expanded", "true");
  zeigeAssistentStart();
  assiEingabe.focus();
}

function schliesseAssistent() {
  assiFenster.hidden = true;
  assiKnopf.setAttribute("aria-expanded", "false");
  assiKnopf.focus();
}

// Ganz nach unten scrollen (neueste Nachricht sichtbar)
function assiNachUnten() {
  assiVerlauf.scrollTop = assiVerlauf.scrollHeight;
}

// Begrüssung mit 3 Beispiel-Fragen. Nur solange noch nichts gefragt wurde.
function zeigeAssistentStart() {
  if (assiGespraech.length > 0 || assiLaeuft) return;
  const t = text();
  assiVerlauf.textContent = "";
  const blase = document.createElement("div");
  blase.className = "assi-blase assi-antwort";
  blase.append(neuesSpan("", t.assiIntro));
  const liste = document.createElement("div");
  liste.className = "assi-beispiele";
  t.assiBeispiele.forEach((beispiel) => {
    const knopf = document.createElement("button");
    knopf.type = "button";
    knopf.className = "assi-beispiel";
    knopf.textContent = beispiel;
    knopf.addEventListener("click", () => stelleFrage(beispiel));
    liste.append(knopf);
  });
  blase.append(liste);
  assiVerlauf.append(blase);
}

// Ein Schritt des Agents als lesbarer Text in der aktuellen Sprache,
// z.B. "Vergleichen: Laax, Stoos (Sa. 5. Dez.)"
function toolText(name, eingabe) {
  const t = text();
  const e = eingabe && typeof eingabe === "object" ? eingabe : {};
  const datum = typeof e.datum === "string" && /^\d{4}-\d{2}-\d{2}$/.test(e.datum) ? kurzesDatum(datumAus(e.datum)) : "";
  const gebiete = Array.isArray(e.gebiete) ? e.gebiete.filter((g) => typeof g === "string").join(", ") : "";
  if (name === "list_resorts") return t.toolListe(typeof e.stadt === "string" ? e.stadt : "", Number.isFinite(e.max_km) ? e.max_km : null);
  if (name === "get_resort_forecast") return t.toolWetter(gebiete || "…", datum);
  if (name === "compare_resorts") return t.toolVergleich(gebiete || "…", datum);
  return String(name).slice(0, 40);
}

// Ein Stück Text mit **fett** und [[berg-id]] sicher in DOM-Knoten verwandeln.
// Nur textContent, nie innerHTML: so kann die Antwort keinen Code in die Seite bringen.
function antwortZeile(textStueck, ziel) {
  const teile = textStueck.split(/(\*\*[^*]+\*\*|\[\[[a-z0-9-]{1,40}\]\])/g);
  teile.forEach((teil) => {
    if (!teil) return;
    const fett = teil.match(/^\*\*([^*]+)\*\*$/);
    const ortTreffer = teil.match(/^\[\[([a-z0-9-]{1,40})\]\]$/);
    if (fett) {
      // Fett kann selbst wieder ein [[ort]] enthalten
      const stark = document.createElement("strong");
      antwortZeile(fett[1], stark);
      ziel.append(stark);
    } else if (ortTreffer) {
      const ort = findeOrt(ortTreffer[1]);
      if (ort && ort.id !== SUCH_ID) {
        // Knopf: zeigt den Ort auf der Karte
        const knopf = document.createElement("button");
        knopf.type = "button";
        knopf.className = "assi-ort";
        knopf.textContent = ortName(ort);
        knopf.addEventListener("click", () => {
          oeffne(ort.id);
          // Handy: Fenster schliessen, damit man die Karte sieht
          if (window.matchMedia("(max-width: 899.98px)").matches) schliesseAssistent();
        });
        ziel.append(knopf);
      }
      // Unbekannte id: einfach weglassen
    } else {
      ziel.append(teil);
    }
  });
}

// Die ganze Antwort: Absätze und Listen ("- ...")
function zeigeAntwort(textGanz, ziel) {
  let liste = null;
  textGanz.split("\n").forEach((zeile) => {
    const sauber = zeile.trim();
    if (!sauber) {
      liste = null;
      return;
    }
    const punkt = sauber.match(/^[-•*]\s+(.*)$/);
    if (punkt) {
      if (!liste) {
        liste = document.createElement("ul");
        ziel.append(liste);
      }
      const eintrag = document.createElement("li");
      antwortZeile(punkt[1], eintrag);
      liste.append(eintrag);
    } else {
      liste = null;
      const absatz = document.createElement("p");
      antwortZeile(sauber, absatz);
      ziel.append(absatz);
    }
  });
}

// Fehlercode vom Worker -> verständlicher Text
function assiFehlerText(code) {
  const f = text().assiFehler;
  if (code === "limit") return f.limit;
  if (code === "ueberlastet") return f.ueberlastet;
  if (code === "keine_verbindung" || code === "offline") return f.offline;
  if (["frage", "eingabe", "zu_gross", "verlauf", "json", "lang"].includes(code)) return f.ungueltig;
  if (code === "abgelehnt") return f.abgelehnt;
  return f.allgemein;
}

// Den Antwort-Strom lesen und jedes Event an "behandle" geben.
// SSE-Format: "event: name\ndata: {...}\n\n"
async function leseEvents(antwort, behandle) {
  const leser = antwort.body.getReader();
  const decoder = new TextDecoder();
  let puffer = "";
  for (;;) {
    const { done, value } = await leser.read();
    if (done) break;
    puffer += decoder.decode(value, { stream: true });
    let ende;
    while ((ende = puffer.indexOf("\n\n")) >= 0) {
      const block = puffer.slice(0, ende);
      puffer = puffer.slice(ende + 2);
      let name = "message";
      let daten = "";
      block.split("\n").forEach((zeile) => {
        if (zeile.startsWith("event:")) name = zeile.slice(6).trim();
        else if (zeile.startsWith("data:")) daten += zeile.slice(5).trim();
      });
      let inhalt = {};
      try {
        inhalt = daten ? JSON.parse(daten) : {};
      } catch (fehler) {
        continue; // kaputtes Event: überspringen
      }
      behandle(name, inhalt);
    }
  }
}

// Eine Frage stellen
async function stelleFrage(frageRoh) {
  const frage = String(frageRoh).trim().slice(0, ASSI_MAX_ZEICHEN);
  const adresse = assistentAdresse();
  if (!frage || assiLaeuft || !adresse) return;
  const t = text();
  assiLaeuft = true;
  assiSenden.disabled = true;
  assiEingabe.value = "";
  passeEingabeHoeheAn();

  // Beim ersten Mal: die Begrüssung weg
  if (assiGespraech.length === 0) assiVerlauf.textContent = "";

  // Die Frage als eigene Blase
  const frageBlase = document.createElement("div");
  frageBlase.className = "assi-blase assi-frage";
  frageBlase.textContent = frage;
  assiVerlauf.append(frageBlase);

  // Die Antwort-Blase: oben die Schritte, darunter die Antwort
  const antwortBlase = document.createElement("div");
  antwortBlase.className = "assi-blase assi-antwort";
  antwortBlase.setAttribute("aria-busy", "true");
  const schritte = document.createElement("ol");
  schritte.className = "assi-schritte";
  const status = document.createElement("p");
  status.className = "assi-status";
  status.append(neuesSpan("assi-punkte", ""), neuesSpan("", t.assiDenkt));
  const inhalt = document.createElement("div");
  inhalt.className = "assi-inhalt";
  antwortBlase.append(schritte, status, inhalt);
  assiVerlauf.append(antwortBlase);
  assiNachUnten();

  const schrittElemente = new Map();   // tool-id -> <li>
  let antwortText = "";
  let fehlerCode = null;

  try {
    const antwort = await fetch(adresse + "/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ frage, lang: sprache, verlauf: assiGespraech.slice(-ASSI_MAX_VERLAUF) }),
      signal: AbortSignal.timeout(90 * 1000),
    });
    if (!antwort.ok || !antwort.body) {
      // Fehler kommen als JSON { fehler: "code" }
      let code = antwort.status === 429 ? "limit" : "allgemein";
      try {
        const daten = await antwort.json();
        if (daten && typeof daten.fehler === "string") code = daten.fehler;
      } catch (fehler) {
        // keine JSON-Antwort
      }
      fehlerCode = code;
    } else {
      await leseEvents(antwort, (name, daten) => {
        if (name === "tool" && typeof daten.id === "string") {
          const eintrag = document.createElement("li");
          eintrag.className = "assi-schritt";
          eintrag.append(neuesIcon("i-lupe"), neuesSpan("", toolText(daten.name, daten.eingabe)));
          schritte.append(eintrag);
          schrittElemente.set(daten.id, eintrag);
        } else if (name === "tool_fertig") {
          const eintrag = schrittElemente.get(daten.id);
          if (eintrag) {
            eintrag.classList.add(daten.ok ? "ok" : "fehler");
            setzeIcon(eintrag.querySelector("use"), daten.ok ? "i-haken" : "i-zu");
          }
        } else if (name === "answer" && typeof daten.text === "string") {
          antwortText = daten.text.slice(0, 4000);
          zeigeAntwort(antwortText, inhalt);
          if (daten.gekuerzt) inhalt.append(neuesSpan("leise", t.assiGekuerzt));
        } else if (name === "error") {
          fehlerCode = typeof daten.code === "string" ? daten.code : "allgemein";
        }
        assiNachUnten();
      });
    }
  } catch (fehler) {
    fehlerCode = fehler instanceof TypeError || fehler.name === "TimeoutError" ? "offline" : "allgemein";
  }

  // Aufräumen: "Denkt nach" weg, Schritte zusammenklappen
  status.remove();
  antwortBlase.removeAttribute("aria-busy");
  if (schritte.children.length > 0) {
    const details = document.createElement("details");
    details.className = "assi-tools";
    const titel = document.createElement("summary");
    titel.textContent = t.assiTools(schritte.children.length);
    details.append(titel, schritte);
    antwortBlase.prepend(details);
  }
  if (!antwortText) {
    const meldungText = document.createElement("p");
    meldungText.className = "assi-fehler";
    meldungText.textContent = assiFehlerText(fehlerCode);
    inhalt.append(meldungText);
  } else {
    // Gedächtnis für Folgefragen (nur Text)
    assiGespraech.push({ rolle: "user", text: frage }, { rolle: "assistant", text: antwortText });
    assiGespraech = assiGespraech.slice(-ASSI_MAX_VERLAUF);
  }
  assiNachUnten();
  assiLaeuft = false;
  assiSenden.disabled = false;
  assiEingabe.focus();
}

// Eingabefeld wächst mit dem Text (höchstens 4 Zeilen, siehe style.css)
function passeEingabeHoeheAn() {
  assiEingabe.style.height = "auto";
  // scrollHeight zählt den Rand (2 x 1px) nicht mit: darum + 2
  const hoehe = assiEingabe.scrollHeight + 2;
  assiEingabe.style.height = `${hoehe}px`;
  // Ab der Höchsthöhe (4 Zeilen, siehe style.css) darf das Feld scrollen
  assiEingabe.style.overflowY = hoehe > assiEingabe.clientHeight + 2 ? "auto" : "hidden";
}

function starteAssistent() {
  if (!assistentAdresse()) return; // ohne Worker-Adresse: kein Assistent
  assiKnopf.hidden = false;
  assiKnopf.addEventListener("click", () => (assiFenster.hidden ? oeffneAssistent() : schliesseAssistent()));
  assiZu.addEventListener("click", schliesseAssistent);
  assiFenster.addEventListener("keydown", (event) => {
    if (event.key === "Escape") schliesseAssistent();
  });
  assiFormular.addEventListener("submit", (event) => {
    event.preventDefault();
    stelleFrage(assiEingabe.value);
  });
  // Enter = senden, Shift+Enter = neue Zeile
  assiEingabe.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      stelleFrage(assiEingabe.value);
    }
  });
  assiEingabe.addEventListener("input", passeEingabeHoeheAn);
}

// 20) Ereignisse und Start
nochmalKnopf.addEventListener("click", () => ladeGruppe(ansicht)); // lädt die fehlende Gruppe
updateKnopf.addEventListener("click", () => location.reload());
sternKnopf.addEventListener("click", wechsleFavorit);
window.addEventListener("online", ladeStillNeu);
window.addEventListener("hashchange", zeigeGewaehltenOrt);
sprachKnoepfe.forEach((knopf) => {
  knopf.addEventListener("click", () => setzeSprache(knopf.dataset.sprache));
});
ansichtKnoepfe.forEach((knopf) => {
  knopf.addEventListener("click", () => wechsleAnsicht(knopf.dataset.ansicht));
});
// Karte wird breiter/schmaler: Beschriftungen neu ausrichten
new ResizeObserver(setzeSeiten).observe(buehne);
// Favoriten-Zeile: breiter/schmaler oder seitlich gescrollt
new ResizeObserver(pruefeFavoritenBreite).observe(favoritenListe);
favoritenListe.addEventListener("scroll", pruefeFavoritenBreite, { passive: true });

// Los geht's: Texte setzen, Platzhalter sofort zeigen, dann die Daten holen
loescheAltenOrt();
ladeFavoriten();      // vor dem ersten Anzeigen: #fav-... soll gleich klappen
beschrifteSeite();
baueTage();
baueKarte();
baueFavoriten();
zeigeGewaehltenOrt(); // lädt die Gruppe des gewählten Ortes
ladeGruppe("stadt");  // die Städte immer laden (macht nichts, wenn sie schon laden)
// Favoriten brauchen ihre Temperatur: Berge (falls einer dabei ist) und eigene Orte
if (favoriten.some((id) => BERGE.some((ort) => ort.id === id))) ladeGruppe("berg");
eigeneOrte.forEach(ladeEigenenOrt);
starteOfflineApp();
starteAssistent();
