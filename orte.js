// ===================================================
// Wetter Schweiz – die festen Ortsdaten (Städte und Bergorte)
// Diese Datei ist die EINE Quelle für die Orte:
//   - die App lädt sie im Browser VOR app.js (<script src="orte.js" defer>)
//   - der Ski-Assistent (worker/) bindet sie mit import ein
// Darum steht hier nur Daten, keine Logik, und alles hängt an globalThis.WETTER_ORTE.
// ===================================================

(function () {
  // Die 12 Städte auf der Karte. "id" steht später in der Adresse (#zuerich).
  // Die erste Stadt (Zürich) ist beim Start gewählt.
  // "name" gibt es in drei Sprachen (de, fr, it). Die id bleibt immer gleich.
  // "seite" sagt, wo der Text neben dem Punkt steht, damit sich nichts überdeckt:
  //   r = rechts, l = links, o = oben, u = unten,
  //   or / ol / ur / ul = schräg (z.B. "or" = oben rechts)
  //   klein = schmale Karte (Name + Temperatur), gross = breite Karte (mit Icon, größer)
  // Die Seiten sind per Skript geprüft: kein Text überdeckt einen anderen,
  // in allen drei Sprachen und auch dann, wenn eine Stadt gewählt ist.
  // Außerdem steht jede Beschriftung klar näher an ihrem eigenen Punkt als an fremden.
  const STAEDTE = [
    { id: "zuerich", name: { de: "Zürich", fr: "Zurich", it: "Zurigo" }, lat: 47.37, lon: 8.54, seite: { klein: "u", gross: "u" } },
    { id: "bern", name: { de: "Bern", fr: "Berne", it: "Berna" }, lat: 46.95, lon: 7.45, seite: { klein: "u", gross: "u" } },
    { id: "basel", name: { de: "Basel", fr: "Bâle", it: "Basilea" }, lat: 47.56, lon: 7.59, seite: { klein: "o", gross: "r" } },
    { id: "genf", name: { de: "Genf", fr: "Genève", it: "Ginevra" }, lat: 46.20, lon: 6.14, seite: { klein: "ur", gross: "r" } },
    { id: "lausanne", name: { de: "Lausanne", fr: "Lausanne", it: "Losanna" }, lat: 46.52, lon: 6.63, seite: { klein: "r", gross: "r" } },
    { id: "luzern", name: { de: "Luzern", fr: "Lucerne", it: "Lucerna" }, lat: 47.05, lon: 8.31, seite: { klein: "r", gross: "r" } },
    { id: "st-gallen", name: { de: "St. Gallen", fr: "Saint-Gall", it: "San Gallo" }, lat: 47.42, lon: 9.38, seite: { klein: "o", gross: "r" } },
    { id: "lugano", name: { de: "Lugano", fr: "Lugano", it: "Lugano" }, lat: 46.00, lon: 8.95, seite: { klein: "r", gross: "r" } },
    { id: "chur", name: { de: "Chur", fr: "Coire", it: "Coira" }, lat: 46.85, lon: 9.53, seite: { klein: "r", gross: "r" } },
    { id: "sion", name: { de: "Sion", fr: "Sion", it: "Sion" }, lat: 46.23, lon: 7.36, seite: { klein: "r", gross: "r" } },
    { id: "neuchatel", name: { de: "Neuchâtel", fr: "Neuchâtel", it: "Neuchâtel" }, lat: 46.99, lon: 6.93, seite: { klein: "o", gross: "l" } },
    { id: "aarau", name: { de: "Aarau", fr: "Aarau", it: "Aarau" }, lat: 47.39, lon: 8.04, seite: { klein: "l", gross: "l" } },
  ];

  // Die Bergorte. "hoehe" = Meter über Meer: Open-Meteo rechnet die Temperatur
  // für genau diese Höhe. Die Namen sind in allen Sprachen gleich.
  // seite "klein: null" = auf der schmalen Karte nicht zeigen (zu wenig Platz).
  // seite "klein: null, gross: null" = gar nicht auf der Karte, aber über die Suche
  // (in der Berge-Ansicht), die Adresse (#berg-arosa) und den Ski-Assistenten erreichbar.
  // Arosa liegt so nah bei Davos, dass auf keiner Karte klar wäre, welcher Punkt
  // wohin gehört. Auf der breiten Karte stehen Bergnamen nie mittig (o/u), siehe style.css.
  // "ski: true" = Skigebiet: diese Orte kennt der Ski-Assistent.
  // Jungfraujoch, Säntis und Pilatus sind Ausflugsberge, keine Skigebiete.
  const BERGE = [
    { id: "berg-zermatt", name: "Zermatt", lat: 46.020, lon: 7.749, hoehe: 1620, ski: true, seite: { klein: "ur", gross: "ur" } },
    { id: "berg-saas-fee", name: "Saas-Fee", lat: 46.109, lon: 7.929, hoehe: 1800, ski: true, seite: { klein: "r", gross: "r" } },
    { id: "berg-verbier", name: "Verbier", lat: 46.096, lon: 7.228, hoehe: 1500, ski: true, seite: { klein: "l", gross: "l" } },
    { id: "berg-jungfraujoch", name: "Jungfraujoch", lat: 46.547, lon: 7.985, hoehe: 3463, ski: false, seite: { klein: "l", gross: "ul" } },
    { id: "berg-grindelwald", name: "Grindelwald", lat: 46.624, lon: 8.041, hoehe: 1034, ski: true, seite: { klein: null, gross: "ol" } },
    { id: "berg-engelberg", name: "Engelberg", lat: 46.821, lon: 8.401, hoehe: 1000, ski: true, seite: { klein: null, gross: "l" } },
    { id: "berg-andermatt", name: "Andermatt", lat: 46.636, lon: 8.594, hoehe: 1444, ski: true, seite: { klein: "ol", gross: "r" } },
    { id: "berg-davos", name: "Davos", lat: 46.802, lon: 9.836, hoehe: 1560, ski: true, seite: { klein: "l", gross: "l" } },
    { id: "berg-st-moritz", name: "St. Moritz", lat: 46.498, lon: 9.839, hoehe: 1822, ski: true, seite: { klein: "u", gross: "l" } },
    { id: "berg-arosa", name: "Arosa", lat: 46.778, lon: 9.676, hoehe: 1775, ski: true, seite: { klein: null, gross: null } },
    { id: "berg-saentis", name: "Säntis", lat: 47.249, lon: 9.343, hoehe: 2502, ski: false, seite: { klein: "r", gross: "r" } },
    { id: "berg-pilatus", name: "Pilatus", lat: 46.979, lon: 8.255, hoehe: 2128, ski: false, seite: { klein: "r", gross: "r" } },
    // Skigebiete nahe Zürich (nicht auf der Karte). Koordinaten und Höhe des Ortes
    // stammen aus der Open-Meteo-Geocoding-API (Stand 29.11.2026).
    { id: "berg-flumserberg", name: "Flumserberg", lat: 47.089, lon: 9.303, hoehe: 1400, ski: true, seite: { klein: null, gross: null } },
    { id: "berg-hoch-ybrig", name: "Hoch-Ybrig", lat: 47.019, lon: 8.809, hoehe: 1041, ski: true, seite: { klein: null, gross: null } },
    { id: "berg-stoos", name: "Stoos", lat: 46.977, lon: 8.663, hoehe: 1317, ski: true, seite: { klein: null, gross: null } },
    { id: "berg-laax", name: "Laax", lat: 46.805, lon: 9.258, hoehe: 1011, ski: true, seite: { klein: null, gross: null } },
    { id: "berg-elm", name: "Elm", lat: 46.919, lon: 9.172, hoehe: 977, ski: true, seite: { klein: null, gross: null } },
    { id: "berg-braunwald", name: "Braunwald", lat: 46.942, lon: 8.996, hoehe: 1371, ski: true, seite: { klein: null, gross: null } },
  ];

  // Jeder Ort weiß, ob er eine Stadt oder ein Berg ist
  STAEDTE.forEach((ort) => { ort.art = "stadt"; });
  BERGE.forEach((ort) => { ort.art = "berg"; });

  globalThis.WETTER_ORTE = { STAEDTE, BERGE };
})();
