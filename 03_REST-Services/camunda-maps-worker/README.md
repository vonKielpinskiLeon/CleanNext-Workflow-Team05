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

Im Projektordner folgenden Befehl ausführen

```bash
npm install
```

## 4. Konfiguration

Die Konfiguration erfolgt über eine `.env`-Datei im Projektordner.

Folgende Umgebungsvariablen werden benötigt

```env
CAMUNDA_BASE_URL=http://localhost:8080/engine-rest
ORS_API_KEY=DEIN_API_SCHLUESSEL
CLEAN_NEXT_ADRESSE=Alexanderplatz, 10178 Berlin
ANFAHRT_KOSTEN_PRO_KM=0.50
```

Eine Vorlage ohne persönlichen API-Schlüssel befindet sich in der Datei `.env.example`.

## 5. Funktionsweise

Der Worker abonniert das folgende External-Task-Topic

`maps_route_berechnen`

Sobald Camunda den entsprechenden Service Task erreicht, führt der Worker folgende Schritte aus

1. Kundenadresse aus den Camunda-Prozessvariablen auslesen.
2. Startadresse und Kundenadresse mithilfe der Photon Geocoding API in Koordinaten umwandeln.
3. Entfernung und Fahrzeit mithilfe der OpenRouteService API berechnen.
4. Anfahrtskosten anhand der ermittelten Entfernung berechnen.
5. Ergebnisse als Prozessvariablen an Camunda zurückgeben.
6. External Task erfolgreich abschließen.

### BPMN-Anbindung

Der External Task ist im Auftragsprozess `CleanNext_Auftragsprozess.bpmn` nach der Aktivität „Reinigungsbedarf analysieren“ eingebunden.

Die Aktivität wird in Camunda Modeler mit folgenden Eigenschaften konfiguriert

- **Aktivitätsname** – Entfernung und Fahrzeit berechnen
- **Task Type** – External
- **Topic** – `maps_route_berechnen`
- **Eingabevariable** – `gebaeudeadresse`

Der Prozessabschnitt ist folgendermaßen aufgebaut

1. Reinigungsbedarf analysieren
2. Entfernung und Fahrzeit berechnen
3. Ressourcen und Terminverfügbarkeit prüfen
4. Reinigungsangebot erstellen

## 6. Berechnung der Anfahrtskosten

Die Anfahrtskosten werden anhand der Entfernung und eines festgelegten Kilometerpreises berechnet.

### Formel

Anfahrtskosten = Entfernung in km × Kosten pro km

Der verwendete Beispielwert beträgt 0,50 € pro Kilometer.

### Beispiel

- Entfernung – 3,84 km
- Kosten pro Kilometer – 0,50 €
- Anfahrtskosten – 1,92 €

Die Anfahrtskosten werden auf zwei Nachkommastellen gerundet.

## 7. Rückgabe an Camunda

Nach erfolgreicher Berechnung stellt der Worker folgende Prozessvariablen bereit

| Prozessvariable | Beschreibung |
|---|---|
| `entfernungKm` | Berechnete Entfernung in Kilometern |
| `fahrzeitMinuten` | Geschätzte Fahrzeit in Minuten |
| `anfahrtskostenEuro` | Berechnete Anfahrtskosten in Euro |

Die Variablen werden an Camunda zurückgegeben und stehen dem weiteren Prozessverlauf zur Verfügung.

## 8. Worker starten

Zunächst Camunda Run starten.

Anschließend im Projektordner folgenden Befehl ausführen

```bash
node worker.js
```

Der Worker verbindet sich mit Camunda, abonniert das Topic `maps_route_berechnen` und wartet auf neue Aufgaben.

Bei erfolgreicher Anmeldung erscheint im Terminal unter anderem

```text
✓ subscribed to topic maps_route_berechnen
CleanNext External Task Worker gestartet.
Warte auf External Tasks...
```

## 9. Geocoding testen

Die Geocoding-Schnittstelle kann unabhängig vom eigentlichen Worker getestet werden.

Dazu folgenden Befehl ausführen

```bash
node test-geocoding.js
```

Bei erfolgreicher Ausführung werden die gefundenen Koordinaten und Adressinformationen in der Konsole ausgegeben.

## 10. Integrationstest in Camunda Run

Der Maps-Worker wurde im Auftragsprozess integriert und getestet.

Für die Integrationstests wurden drei unterschiedliche Testfälle durchgeführt.

| Testfall | Erwartetes Ergebnis | Ergebnis |
|---|---|---|
| Gültige Adresse | Entfernung, Fahrzeit und Kosten werden zurückgegeben | Bestanden |
| Fehlende Adresse | Fehlermeldung und Incident nach drei Versuchen | Bestanden |
| Ungültige Adresse | Keine Koordinaten gefunden, Incident nach drei Versuchen | Bestanden |

### Test 1 – Gültige Adresse

**Testadresse**

Friedrichstraße 43, 10117 Berlin

**Ergebnis**

- Entfernung – 2,66 km
- Fahrzeit – 9 Minuten
- Anfahrtskosten – 1,33 Euro

Die drei Ergebnisvariablen wurden erfolgreich in Camunda gespeichert.

Der Maps-External-Task wurde erfolgreich abgeschlossen und der Auftragsprozess fortgesetzt.

### Test 2 – Fehlende Adresse

**Testbedingung**

Die Prozessvariable `gebaeudeadresse` wurde für den Test aus der Prozessinstanz entfernt.

**Ergebnis**

Der Worker hat die fehlende Adresse erkannt und folgende Fehlermeldung ausgegeben

```text
Die Prozessvariable 'gebaeudeadresse' fehlt.
```

Nach drei fehlgeschlagenen Versuchen wurde in Camunda ein Incident erstellt.

Die automatische Wiederholung wurde beendet.

### Test 3 – Ungültige Adresse

**Testadresse**

QzxvNichtVorhanden 99999, 10117 Berlin

**Ergebnis**

Der Worker konnte für die angegebene Kundenadresse keine Koordinaten ermitteln.

Die Fehlermeldung lautete

```text
Keine Koordinaten für folgende Adresse gefunden: QzxvNichtVorhanden 99999, 10117 Berlin
```

Nach drei fehlgeschlagenen Versuchen wurde in Camunda ein Incident erstellt.

Die automatische Wiederholung wurde beendet.

### Fehlerbehandlung

Der Worker führt bei Fehlern maximal drei Versuche durch.

Die verbleibende Anzahl der Wiederholungsversuche wird bei jedem Fehler reduziert.

Bei 0 erstellt Camunda einen Incident und stoppt die automatische Wiederholung des External Tasks.

Die Fehlerbehandlung wurde mit einer fehlenden und einer ungültigen Gebäudeadresse erfolgreich getestet.

### Zusammenfassung der Testergebnisse

- Erfolgreiche Routenberechnung – Bestanden
- Fehlende Gebäudeadresse – Bestanden
- Ungültige Gebäudeadresse – Bestanden
- Rückgabe der Prozessvariablen – Bestanden
- Begrenzung der Wiederholungsversuche – Bestanden
- Incident-Erstellung bei dauerhaftem Fehler – Bestanden