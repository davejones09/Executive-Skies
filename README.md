# Executive Skies

**Private Jet Operations** – eine Wirtschaftssimulation, in der du deinen eigenen Privatjet-Charterbetreiber aufbaust. Du startest mit einem gebrauchten Very-Light-Jet deiner Wahl (Phenom 100, Citation M2 oder HondaJet) und zusammen rund 3 Mio. € und baust die Flotte bis zu Lineage 1000, Global 7500 oder BBJ aus.

## Spielen

Das Spiel ist eine einzelne HTML-Seite ohne Build-Schritt. Lokal starten:

```bash
python3 -m http.server 8000
# dann http://localhost:8000 öffnen
```

Direkt per Doppelklick (`file://`) lädt die Live-Karte nicht, weil der Browser dann `map.json` blockiert. Deshalb lieber den kleinen Webserver verwenden.

## Inhalt

- **Flotte:** 32 Jet-Familien mit über 60 Varianten von Embraer, Cessna, Honda, Pilatus, Bombardier, Gulfstream, Dassault, Airbus und Boeing. Neubestellung mit Lieferzeit, Gebrauchtmarkt und Leasing.
- **Flughäfen:** 70 echte Flughäfen in Europa und auf der Langstrecke, mit Pistenlänge, Gebührenniveau und Nachfrage.
- **Dispo-Board:** Umlaufplan als Zeitleiste. Aufträge werden in Lücken eingeschoben, Leerflüge plant das Spiel automatisch.
- **Kalkulator:** Angebote selbst kalkulieren (variable Kosten, Fixkostenanteil, Aufschlag). Kunden vergleichen mit der Konkurrenz und antworten mit Zusage oder Absage samt Grund.
- **Hin- und Rückflüge** mit getrenntem Rückflug oder bezahltem Standby, inklusive vorzeitigem Rückflug mit Teilerstattung.
- **Live-Karte** mit fliegenden Jets.
- **Ereignisse:** technische Ausfälle, Wetter, Fluglotsenstreiks, Kerosinpreis, Sonderwünsche, Saisons und Großevents.
- **Finanzen:** monatliche GuV mit Abschreibung, Kreditrahmen, Crew-Dienstzeiten und Freelance-Crew.

## Dateien

| Datei | Inhalt |
|---|---|
| `index.html` | das komplette Spiel (HTML, CSS, JavaScript) |
| `map.json` | projizierte Küstenlinien für die Live-Karte (Natural Earth, Public Domain) |
| `img/` | Jet-, Kabinen- und Szenenbilder |

## Ton

Die Geräusche in `sound/` (Büro-Kulisse und Flieger) sind lizenzfreie Aufnahmen, für das Spiel gekürzt, angeglichen und komprimiert.

## Hinweise

Die Flugzeugdaten (Reichweite, Verbrauch, Preise) sind Richtwerte auf Basis von Herstellerangaben. Hersteller- und Modellnamen gehören ihren jeweiligen Eigentümern. Die Bilder sind KI-generiert und zeigen keine echten Lackierungen.
