# Executive Skies – Projektinfos für Claude Code

Wirtschaftssimulation: Aufbau eines Privatjet-Charterbetreibers. Möglichst realistisch, aber fair.
Spielbar im Browser, ohne Build-Schritt. Deployment über GitHub Pages (Branch `main`, Ordner `/`).

## Zusammenarbeit

- Sprache: Deutsch, locker. Kurze, klare Antworten.
- **Vor jedem Bauen erst einen Plan vorlegen und auf „Updaten“ warten.** Kurzes Feedback von David wird als Korrektur verstanden.
- Neue Features in Phasen und Teilen planen, nicht alles auf einmal.
- Jede Änderung auf einem eigenen Branch mit Pull Request, nicht direkt auf `main`.
- Nach jeder Änderung testen (siehe unten) und dabei auch auf Balance achten, nicht nur auf Fehler.

## Aufbau

Alles steckt in `index.html` (CSS + ein `<script>`-Block). Die Abschnitte im Script sind mit Kommentaren markiert:

| Abschnitt | Inhalt |
|---|---|
| `DATEN` | Konstanten, Klassen (`CLS`, `C_RATE`, `C_CREW` …), Flughäfen `AP`, Jet-Familien `FAM` mit Varianten |
| `SAISON & EVENTS` | Nachfragefaktoren `SKI`, `SUM`, Großevents `EVT`, `dmul()` |
| `HELFER` | Formatierung, Datum (Spielzeit `t` = Stunden seit 01.01.2026 UTC), Distanz |
| `ZUSTAND` | Spielstand `S`, `newGame()`, `migrate()` für alte Spielstände |
| `KOSTEN & PLANUNG` | `flightCost`, `rebuild()` (Umlauf neu aufbauen, Leerflüge automatisch, Crew-Dienstzeit), `jobsFor`, `plan()` |
| `MARKT & ANFRAGEN` | Gebrauchtmarkt, `genReq()` (Vorlaufzeiten, Lückenfüller, Standby) |
| `ENGINE` | Zeitschleife `advance` → `processUntil`, `hourTick`, `dayTick`, `closeMonth`, Ausfälle (AOG), Verspätungen, vorzeitiger Standby-Rückflug |
| `ANGEBOTE & MELDUNGEN` | `sendQuote`, `answer` (Kundenentscheidung), Sonderwünsche, Meldungen (`notes`) |
| `AKTIONEN` | `ACT`: alle Klick-Handler (`data-a="…"`), Änderungen über `data-c="…"` |
| `KALKULATOR` | Angebots-Kalkulator-Modal |
| `KARTE` | Live-Karte (Mercator, Parameter aus `map.json`) |
| `DARSTELLUNG` | Views `V.dash`, `V.dispo`, `V.fleet`, `V.market`, `V.hubs`, `V.fin`, `draw()` |
| `SPEICHERN` | localStorage `jetsim-save` (+ optional Claude-Artifact-DB, auf GitHub Pages inaktiv) |

### Wichtige Konzepte

- **Umlauf:** `j.legs` ist die einzige Wahrheit. Legs: `charter`, `ferry` (Leerflug, wird von `rebuild` immer neu erzeugt), `wait` (bezahltes Standby), `stay` (Rückkehr zur Basis). Zusammengehörige Legs haben dieselbe `jid`, `rid` verweist auf die Anfrage.
- **Einplanen:** `plan(j,r)` baut den Umlauf mit dem neuen Auftrag neu auf und liefert Mehrkosten (inkl. eingesparter Leerflüge). Erst bei Zusage wird `j.legs = p.legs` gesetzt.
- **Angebote** blockieren keinen Jet. Bei einer Zusage werden kollidierende Angebote desselben Jets zurückgezogen.
- **Umsatz** zählt in der GuV erst beim Fliegen (`rev` am letzten Charter-Leg), Geld kommt bei Zusage aufs Konto.
- **Spielstand-Kompatibilität:** Bei Strukturänderungen `S.v` erhöhen und `migrate()` erweitern. Alte Spielstände müssen ladbar bleiben.

### Balance (Stand Teil A)

- Crew: max. 13 h Dienst, danach 10 h Ruhe; ab 17 Einsatztagen/Monat Freelance-Crew (950 €/Tag/Pilot).
- Anfragen pro Tag: `8 + 4×Hubs + 1,5×Jets` (max. 60), 18 % Lückenfüller.
- Ziel: guter Monat mit 2 Jets und ~140 Blockstunden endet leicht im Plus. Ein Jet allein ≈ ±0.
- Zeit: 1× = 1 Spielstunde in 15 s.

## Testen

```bash
python3 -m http.server 8765   # im Repo-Ordner
```

Dann mit Headless-Chrome (puppeteer-core) testen. `window.__jet` gibt Zugriff auf `S`, `advance`, `plan`, `sendQuote`, `draw` und `ui`.
Bewährt hat sich ein Bot, der über mehrere Spielmonate Angebote abgibt. Dabei prüfen:

- keine JavaScript-Fehler
- keine Überschneidungen im Umlauf (`legs[i].dep >= legs[i-1].arr`) und lückenlose Orte (`legs[i].from === legs[i-1].to`)
- Blockstunden pro Jet und Monatsergebnis plausibel
- Screenshots von Übersicht, Dispo und Kalkulator bei 1440 px und 400 px Breite

## Bilder

- Jets: `img/<familie>.webp`, freigestellt (echte Transparenz), 3/4-Ansicht von vorn, weiß mit champagnergoldenem Zierstreifen, ohne Logos und Schrift.
- GPT liefert manchmal ein **aufgemaltes** Schachbrettmuster statt Transparenz. Dann lieber mit „plain pure white background“ neu erstellen lassen. Weißer Hintergrund lässt sich sauber entfernen.
- Kabinen: `img/kabine-<klasse>.webp`, Szenen: `startscreen`, `hangar`, `fbo-lounge`, `ops-center`.
- Noch ohne Bild (Silhouette): Cessna (`citation-m2`, `citation-cj3`, `citation-cj4`, `citation-latitude`, `citation-longitude`, `citation-sovereign`, `citation-x`) und Bombardier (`learjet-75`, `challenger-350`, `challenger-650`, `global-6500`, `global-7500`). Fertige Bilder in `IMGS` eintragen.

## Fahrplan

- **Teil B:** KI-Konkurrenz (3–4 Betreiber mit Flotten und Preisstrategie, Rangliste), Stammkunden mit Reputation, Disponent mit Regeln (Mindestmarge, max. Leerflug, Aufschlag), weitere Ereignisse.
- **Phase 2:** Crews (Musterberechtigungen, Dienstpläne, Einstellen), Wartung (Checks mit Standzeiten), AOC/CAMO.
- **Phase 3/4:** Feinschliff, Meilensteine, Balancing.
