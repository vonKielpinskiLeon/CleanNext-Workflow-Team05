\# CleanNext – JavaScript External Task Worker



\## 1. Projektbeschreibung



Dieser JavaScript External Task Worker erweitert den Camunda-7-Prozess von CleanNext um eine externe Routenberechnung.



Der Worker ermittelt anhand der Kundenadresse die Entfernung und Fahrzeit zwischen dem Unternehmensstandort und dem Einsatzort.



Zusätzlich werden die Anfahrtskosten berechnet und als Prozessvariablen an Camunda zurückgegeben.



\## 2. Verwendete Technologien



\- Node.js

\- JavaScript

\- Camunda 7 External Task Client

\- OpenRouteService API

\- Photon Geocoding API

\- dotenv



\## 3. Installation



Voraussetzungen:

\- Node.js

\- npm

\- Camunda 7 Run

\- OpenRouteService API-Schlüssel



Abhängigkeiten installieren:



```bash

npm install

```



\## 4. Konfiguration



Die Konfiguration erfolgt über eine `.env`-Datei.



Benötigte Variablen:



```env

CAMUNDA\_BASE\_URL=http://localhost:8080/engine-rest

ORS\_API\_KEY=DEIN\_API\_SCHLUESSEL

CLEAN\_NEXT\_ADRESSE=Alexanderplatz, 10178 Berlin

ANFAHRT\_KOSTEN\_PRO\_KM=0.50

```



Der API-Schlüssel darf nicht veröffentlicht werden.



\## 5. Funktionsweise



Der Worker abonniert das External-Task-Topic:



`maps\_route\_berechnen`



Anschließend werden folgende Schritte ausgeführt:



1\. Kundenadresse aus den Camunda-Prozessvariablen auslesen.

2\. Startadresse und Kundenadresse mithilfe von Photon in Koordinaten umwandeln.

3\. Entfernung und Fahrzeit über OpenRouteService ermitteln.

4\. Anfahrtskosten anhand der Entfernung berechnen.

5\. Ergebnisse an Camunda zurückgeben.



\## 6. Berechnung der Anfahrtskosten



Die Berechnung erfolgt nach folgender Formel:



Anfahrtskosten = Entfernung in km × Kosten pro km



Der verwendete Beispielwert beträgt 0,50 € pro Kilometer.



\## 7. Rückgabe an Camunda



Der Worker stellt folgende Prozessvariablen bereit:



\- `entfernungKm`

\- `fahrzeitMinuten`

\- `anfahrtskostenEuro`



Nach erfolgreicher Berechnung wird der External Task abgeschlossen.



\## 8. Worker starten



Camunda Run starten und anschließend im Projektordner ausführen:



```bash

node worker.js

```



Der Worker wartet anschließend auf neue External Tasks.

