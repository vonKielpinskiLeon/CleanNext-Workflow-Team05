import dotenv from "dotenv";

dotenv.config();

const API_KEY = process.env.ORS_API_KEY;

const adresse = "Alexanderplatz, 10178 Berlin, Deutschland";

async function testGeocoding() {
  try {
    if (!API_KEY) {
      throw new Error("ORS_API_KEY fehlt in der .env-Datei.");
    }

    const url = new URL("https://api.heigit.org/photon/v1/api");

    url.searchParams.set("q", adresse);
    url.searchParams.set("limit", "1");
    url.searchParams.set("lang", "de");
    url.searchParams.set("countrycode", "DE");

    console.log("Teste Geocoding...");
    console.log("Adresse:", adresse);

    const response = await fetch(url, {
      headers: {
        Authorization: API_KEY,
      },
    });

    console.log("HTTP-Status:", response.status);

    const data = await response.json();

    if (!response.ok) {
      throw new Error(JSON.stringify(data));
    }

    if (!data.features || data.features.length === 0) {
      throw new Error("Keine Koordinaten gefunden.");
    }

    const koordinaten = data.features[0].geometry.coordinates;

    console.log("Geocoding erfolgreich!");
    console.log("Gefundene Koordinaten:", koordinaten);
    console.log("Ergebnis:", data.features[0].properties);

  } catch (error) {
    console.error("Geocoding-Test fehlgeschlagen:", error.message);
  }
}

testGeocoding();