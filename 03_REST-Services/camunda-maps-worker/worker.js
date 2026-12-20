import { Client, logger, Variables } from "camunda-external-task-client-js";
import dotenv from "dotenv";

dotenv.config();

// ==========================================
// 1. KONFIGURATION
// ==========================================

const client = new Client({
  baseUrl: process.env.CAMUNDA_BASE_URL,
  use: logger,
  asyncResponseTimeout: 10000,
});

const API_KEY = process.env.ORS_API_KEY;

const START_ADRESSE = process.env.CLEAN_NEXT_ADRESSE;

const KOSTEN_PRO_KM = Number(
  process.env.ANFAHRT_KOSTEN_PRO_KM
);

const PHOTON_URL = "https://api.heigit.org/photon/v1";

const DIRECTIONS_URL =
  "https://api.heigit.org/openrouteservice/v2/directions/driving-car";


// ==========================================
// 2. ADRESSE IN KOORDINATEN UMWANDELN
// ==========================================

async function adresseGeocodieren(adresse) {

  const url = new URL(`${PHOTON_URL}/api`);

  url.searchParams.set("q", adresse);
  url.searchParams.set("limit", "1");
  url.searchParams.set("lang", "de");
  url.searchParams.set("countrycode", "DE");

  const response = await fetch(url, {
    headers: {
      Authorization: API_KEY,
    },
  });

  if (!response.ok) {
    throw new Error(
      `Geocoding fehlgeschlagen: ${response.status}`
    );
  }

  const data = await response.json();

  if (!data.features || data.features.length === 0) {
    throw new Error(
      `Keine Koordinaten für folgende Adresse gefunden: ${adresse}`
    );
  }

  // Photon liefert [Längengrad, Breitengrad].
  const koordinaten = data.features[0].geometry.coordinates;

  return koordinaten;
}


// ==========================================
// 3. ENTFERNUNG UND FAHRZEIT ABFRAGEN
// ==========================================

async function routeBerechnen(startKoordinaten, zielKoordinaten) {

  const response = await fetch(DIRECTIONS_URL, {
    method: "POST",

    headers: {
      Authorization: API_KEY,
      "Content-Type": "application/json",
    },

    body: JSON.stringify({
      coordinates: [
        startKoordinaten,
        zielKoordinaten,
      ],
    }),
  });

  if (!response.ok) {
    const fehlerText = await response.text();

    throw new Error(
      `Routenabfrage fehlgeschlagen: ${response.status} - ${fehlerText}`
    );
  }

  const data = await response.json();

  if (!data.routes || data.routes.length === 0) {
    throw new Error("Es wurde keine Route gefunden.");
  }

  const route = data.routes[0].summary;

  // Entfernung von Metern in Kilometer umrechnen.
  const entfernungKm = route.distance / 1000;

  // Fahrzeit von Sekunden in Minuten umrechnen.
  const fahrzeitMinuten = route.duration / 60;

  return {
    entfernungKm: Math.round(entfernungKm * 100) / 100,

    fahrzeitMinuten: Math.round(fahrzeitMinuten),
  };
}


// ==========================================
// 4. ANFAHRTSKOSTEN BERECHNEN
// ==========================================

function anfahrtskostenBerechnen(entfernungKm) {

  const kosten = entfernungKm * KOSTEN_PRO_KM;

  return Math.round(kosten * 100) / 100;
}


// ==========================================
// 5. MAPS EXTERNAL TASK
// ==========================================

client.subscribe(
  "maps_route_berechnen",
  async function ({ task, taskService }) {

    try {

      console.log("--------------------------------");
      console.log("Maps External Task gestartet.");

      // Kundenadresse aus Camunda auslesen.
      const kundenadresse = task.variables.get("gebaeudeadresse");

      if (!kundenadresse) {
        throw new Error(
          "Die Prozessvariable 'gebaeudeadresse' fehlt."
        );
      }

      if (!API_KEY || !START_ADRESSE || !Number.isFinite(KOSTEN_PRO_KM)) {
        throw new Error(
          "Die Konfiguration in der .env-Datei ist unvollständig."
        );
      }

      console.log("Startadresse:", START_ADRESSE);
      console.log("Kundenadresse:", kundenadresse);

      // Start- und Zieladresse geocodieren.
      const startKoordinaten =
        await adresseGeocodieren(START_ADRESSE);

      const zielKoordinaten =
        await adresseGeocodieren(kundenadresse);

      // Route über OpenRouteService berechnen.
      const route = await routeBerechnen(
        startKoordinaten,
        zielKoordinaten
      );

      // Anfahrtskosten berechnen.
      const anfahrtskostenEuro =
        anfahrtskostenBerechnen(route.entfernungKm);

      console.log("Entfernung:", route.entfernungKm, "km");
      console.log("Fahrzeit:", route.fahrzeitMinuten, "Minuten");
      console.log("Anfahrtskosten:", anfahrtskostenEuro, "Euro");

      // Werte als Camunda-Prozessvariablen speichern.
      const variables = new Variables();

      variables.set("entfernungKm", route.entfernungKm);
      variables.set("fahrzeitMinuten", route.fahrzeitMinuten);
      variables.set("anfahrtskostenEuro", anfahrtskostenEuro);

      // External Task abschließen und Variablen zurückgeben.
      await taskService.complete(task, variables);

      console.log("Maps External Task erfolgreich abgeschlossen.");
      console.log("--------------------------------");

    } catch (error) {

      console.error("Fehler beim Maps External Task:", error.message);

      await taskService.handleFailure(task, {
        errorMessage: error.message,
        errorDetails: error.stack || "",
        retries: 0,
        retryTimeout: 10000,
      });

    }

  }
);


// ==========================================
// 6. BISHERIGE EXTERNAL TASKS
// ==========================================

const topics = [
  "einsatzmitteilung-versenden",
  "einsatzabschluss-melden",
  "bodenreinigung-durchfuehren",
  "nachreinigung-durchfuehren",
];

for (const topic of topics) {

  client.subscribe(topic, async function ({ task, taskService }) {

    console.log(
      `Task abgeschlossen für Topic "${topic}" (ID: ${task.id})`
    );

    const vars = new Variables();

    vars.set("testWorkerErledigt", true);

    await taskService.complete(task, vars);

  });

}

console.log("CleanNext External Task Worker gestartet.");
console.log("Warte auf External Tasks...");