# CleanNext – Maps External Task Worker

## 1. Projektbeschreibung

Dieser JavaScript External Task Worker erweitert den Camunda-7-Prozess von CleanNext um eine externe Routenberechnung.

Anhand der Kundenadresse ermittelt der Worker die Entfernung und Fahrzeit zwischen dem Unternehmensstandort und dem Einsatzort.

Zusätzlich werden die Anfahrtskosten berechnet und die Ergebnisse als Prozessvariablen an Camunda zurückgegeben.

## 2. Verwendete Technologien

- **Node.js** – Ausführungsumgebung für JavaScript
- **JavaScript** – Programmiersprache des Workers
- **Camunda 7 External Task Client** – Kommunikation mit Camunda
- **OpenRouteService API** – Berechnung von Routen und Fahrzeiten
- **Photon Geocoding API** – Umwandlung von Adressen in Koordinaten
- **dotenv** – Verwaltung der Umgebungsvariablen

## 3. Installation

### Voraussetzungen

- Node.js
- npm
- Camunda 7 Run
- OpenRouteService API-Schlüssel

### Abhängigkeiten installieren

Im Projektordner folgenden Befehl ausführen:

```bash
npm install
```

## 4. Konfiguration

Die Konfiguration erfolgt über eine `.env`-Datei im Projektordner.

Folgende Umgebungsvariablen werden benötigt:

```env
CAMUNDA_BASE_URL=http://localhost:8080/engine-rest
ORS_API_KEY=DEIN_API_SCHLUESSEL
CLEAN_NEXT_ADRESSE=Alexanderplatz, 10178 Berlin
ANFAHRT_KOSTEN_PRO_KM=0.50
```

**Wichtig:** Die `.env`-Datei enthält vertrauliche Zugangsdaten und darf nicht auf GitHub veröffentlicht werden.

Eine Vorlage ohne persönlichen API-Schlüssel befindet sich in der Datei `.env.example`.

## 5. Funktionsweise

Der Worker abonniert das folgende External-Task-Topic:

`maps_route_berechnen`

Sobald Camunda den entsprechenden Service-Task erreicht, führt der Worker folgende Schritte aus:

1. Kundenadresse aus den Camunda-Prozessvariablen auslesen.
2. Startadresse und Kundenadresse mithilfe der Photon Geocoding API in Koordinaten umwandeln.
3. Entfernung und Fahrzeit mithilfe der OpenRouteService API berechnen.
4. Anfahrtskosten anhand der ermittelten Entfernung berechnen.
5. Ergebnisse als Prozessvariablen an Camunda zurückgeben.
6. External Task erfolgreich abschließen.

## 6. Berechnung der Anfahrtskosten

Die Anfahrtskosten werden anhand der Entfernung und eines festgelegten Kilometerpreises berechnet.

**Formel:**

Anfahrtskosten = Entfernung in km × Kosten pro km

Der verwendete Beispielwert beträgt 0,50 € pro Kilometer.

**Beispiel:**

- Entfernung: 3,84 km
- Kosten pro Kilometer: 0,50 €
- Anfahrtskosten: 1,92 €

## 7. Rückgabe an Camunda

Nach erfolgreicher Berechnung stellt der Worker folgende Prozessvariablen bereit:

| Prozessvariable | Beschreibung |
|---|---|
| `entfernungKm` | Berechnete Entfernung in Kilometern |
| `fahrzeitMinuten` | Geschätzte Fahrzeit in Minuten |
| `anfahrtskostenEuro` | Berechnete Anfahrtskosten in Euro |

Die Variablen werden an Camunda zurückgegeben und stehen dem weiteren Prozessverlauf zur Verfügung.

## 8. Worker starten

Zunächst Camunda Run starten.

Anschließend im Projektordner folgenden Befehl ausführen:

```bash
node worker.js
```

Der Worker verbindet sich mit Camunda, abonniert die konfigurierten External-Task-Topics und wartet auf neue Aufgaben.

## 9. Geocoding testen

Die Geocoding-Schnittstelle kann unabhängig vom eigentlichen Worker getestet werden.

Dazu folgenden Befehl ausführen:

```bash
node test-geocoding.js
```

Bei erfolgreicher Ausführung werden die gefundenen Koordinaten und Adressinformationen in der Konsole ausgegeben.