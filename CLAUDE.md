# Executive Skies – Projektinfos für Claude Code

Wirtschaftssimulation: Aufbau eines Privatjet-Charterbetreibers. Möglichst realistisch, aber fair.
Spielbar im Browser, ohne Build-Schritt. Deployment über GitHub Pages (Branch `main`, Ordner `/`).

## Zusammenarbeit

- Sprache: Deutsch, locker. Kurze, klare Antworten.
- Kurzes Feedback von David wird als Korrektur verstanden.
- Neue Features in Phasen und Teilen planen, nicht alles auf einmal.
- Das Repo ist öffentlich: keine persönlichen Daten in Code, Commits oder Doku.

## Ablauf bei Updates (wie bei Flaggschiff)

1. Plan vorlegen und dabei sagen, welche neuen Bilder gebraucht werden (Motiv, Format, Dateiname).
2. David lädt die Bilder in den Ordner `neue-bilder/` hoch und schreibt „Bereit für Update“. Dann `git pull origin main`, Bilder prüfen, freistellen bzw. komprimieren und nach `img/` übernehmen.
3. **Erst bauen, wenn David „Updaten“ schreibt.**
4. Testen (siehe unten): Handy (400 px) und PC (1440 px), keine JavaScript-Fehler, ein alter Spielstand lädt noch, `node tools/simulation.js` für die Balance.
5. `VERSION` in `index.html` erhöhen, bei Strukturänderungen auch `S.v` und `migrate()`.
6. Updatelog fortschreiben (`docs/updatelog.md`, neueste Version am Ende, „· aktuell“ nur bei der neuesten) und `python3 tools/updatelog_pdf.py` für `docs/Updatelog.pdf` ausführen.
7. Eigener Branch und Pull Request auf `main`. David merged selbst.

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
| `WETTBEWERB & KUNDEN` | `VERSION`, KI-Betreiber `RIVALS` (Gebote `rivalBids`, Monatsabschluss `rivalsMonth`), Stammkunden `CUSTS` (Ruf `custRep`, `custMonth`), Newsletter `news()`, `overhead()` |
| `ENGINE` | Zeitschleife `advance` → `processUntil`, `hourTick`, `dayTick`, `closeMonth`, Ausfälle (AOG), Verspätungen, vorzeitiger Standby-Rückflug |
| `ANGEBOTE & MELDUNGEN` | `sendQuote`, `answer` (Kundenentscheidung), Sonderwünsche, Meldungen (`notes`) |
| `AKTIONEN` | `ACT`: alle Klick-Handler (`data-a="…"`), Änderungen über `data-c="…"` |
| `KALKULATOR` | Angebots-Kalkulator-Modal |
| `KARTE` | Live-Karte (Mercator, Parameter aus `map.json`) |
| `DARSTELLUNG` | Views `V.dash`, `V.dispo`, `V.fleet`, `V.cust`, `V.comp`, `V.market`, `V.hubs`, `V.fin`, `draw()` |
| `SPEICHERN` | localStorage `jetsim-save` (+ optional Claude-Artifact-DB, auf GitHub Pages inaktiv) |

### Wichtige Konzepte

- **Umlauf:** `j.legs` ist die einzige Wahrheit. Legs: `charter`, `ferry` (Leerflug, wird von `rebuild` immer neu erzeugt), `wait` (bezahltes Standby), `stay` (Rückkehr zur Basis). Zusammengehörige Legs haben dieselbe `jid`, `rid` verweist auf die Anfrage.
- **Verlegungen & Empty Legs:** Leerflüge mit `man=1` liegen fest und werden von `rebuild` nicht neu erzeugt (eigene Verlegung `jid 'P…'`, oder ein automatischer Leerflug mit `auto=1`, sobald er als Empty Leg angeboten wird). `l.el={price,st:'offen'|'gebucht'|'verfallen',pax}`; Buchung stündlich in `elTick` (`elHour`), Umsatz über `l.rev` am Leerflug, Erstattung bei Ausfall in `replan` (`elRefund`).
- **Dienstzeit-Fallback:** `rebuild` ruft `rebuild0` auf; scheitert die Crew-Dienstzeit, wird der Leerflug der Gruppe, die den Dienst eröffnet (`dsg`), auf den Vorabend gelegt (Ankunft ≥ 10 h + 1 h vor Abflug), bis zu 8 Versuche.
- **Einplanen:** `plan(j,r)` baut den Umlauf mit dem neuen Auftrag neu auf und liefert Mehrkosten (inkl. eingesparter Leerflüge). Erst bei Zusage wird `j.legs = p.legs` gesetzt.
- **Angebote** blockieren keinen Jet. Bei einer Zusage werden kollidierende Angebote desselben Jets zurückgezogen.
- **Umsatz** zählt in der GuV erst beim Fliegen (`rev` am letzten Charter-Leg), Geld kommt bei Zusage aufs Konto.
- **Konkurrenz:** Die vier KI-Betreiber bieten nur, wenn ein Jet passt und frei in der Nähe steht (max. 1.600 km). Dazu bieten oft „andere Anbieter“ ohne Namen. Der Kunde wählt mit `decide()`: effektiver Preis `offerEff` = Preis × (1 − Boni aus `offerParts`: Klasse, Anreise `d0`, Ruf/Pünktlichkeit, Heimatmarkt 350 km, schnelle Antwort), gewichtet nach Kundentyp (`DW`), dazu weiches Budget `budOk` (ab +25 % sicher abgelehnt). Absagegrund aus `lossWhy`. Pünktlichkeit `pqSum` geglättet ((pünktlich+18)/(alle+20)), Ruf+Pünktlichkeit im Score gedeckelt (±4,5 % × Gewicht). Leerflüge landen 1,5 h vor dem Charter. Wäre unser Angebot nur am Budget gescheitert, kommt mit Wahrscheinlichkeit `HAGGLE[Kundentyp]` ein Gegenangebot (`counter` → Meldung Typ `counter`, `counterDone`, Buchung über `win`). In den ersten 3 Monaten Neukunden-Anfragen ohne Konkurrenz (`r.intro`). Anfragen ohne unser Angebot gehen beim Ablauf an die Konkurrenz (`settleLost`).
- **Stammkunden:** Ruf 0–100. Pünktlich +3, verspätet (> 1 h) −6×Anspruch, Subcharter −4, Storno −15, Wunsch erfüllt +4/abgelehnt −3. Ab 80 Direktanfragen, unter 25 Abwanderung zur Konkurrenz, ab 40 Rückkehr. Kunden mit hohem Anspruch vergleichen monatlich die Pünktlichkeit mit der Konkurrenz.
- **Hubs:** Abschnitt `HUBS`. `S.hubX[icao]={sz,lounge}` (`hx`), Größen `HUB_SZ` (2/5/10 Plätze), Kosten `hubMonthly()`, Jets über Kapazität stehen draußen (`isOut`, Parkgebühr, Winter-AOG ×1,25). Crew-Übernachtungen: `nightsDiff` vergleicht Umlauf mit/ohne Auftrag über denselben Horizont (`p.hotel`, kann negativ sein), max. `MAX_NIGHTS` = 3 am Stück; gebucht täglich in `hotelTick` (`S.cur.hotel`, `j.awayN`). ~30 % der Anfragen ab Hub, ~12 % zum Hub (`genReq`). Lounge: Budget +5 %, Ruf +1 je Abflug. Neue Hubs bringen `regionalCusts` (`C.reg=1`).
- **Crew:** Abschnitt `CREW`. `S.crew` (Rolle `cpt|fo|fa`, `tr` = Familien-IDs, `sk` 1–5, `sat`, `sal`, `jet`, `st` aktiv|training), `S.pool` Personalmarkt (Startbestand `poolTick`, täglich `poolDay`: 0–2 neue, max. `POOL_MAX`=8, bis 7 Tage, ab Tag 3 Abwerbung durch Konkurrenz, `c.at` = seit wann; Sonderpiloten Emil/Julia mit `sp`). Bedarf `needP`/`needF`, Status `crewGap`, Kapazität `crewCap` = 16 Tage pro Person; Rest Freelance in `crewMonth` (Monatsabschluss, auch Gehälter, Zufriedenheit, Kündigungen). Type Rating: `train`, fertig in `crewTick`. Rating-Gruppen `TR_GRP` (gleiches Rating → Unterschiedsschulung 2–4 Tage, 10 %), verwandt `TR_REL` (halbe Zeit/Kosten), `trKind`/`trCost`/`trDays`. Verspätungschance × (1,15 − 0,05 × Können).
- **Wartung:** Abschnitt `WARTUNG`. `j.wear` 0–100, `j.mh` Stunden seit kleinem Check (`MX_A` = 200), `j.lastC` letzter großer Check (jährlich). Checks sind Legs `k:'mx'` (`mx:'a'|'c'`, Boden wie `stay`), geplant über `mxCheck`/`mxModal`, automatisch über `mxAuto` (Sim-Bot, später Disponent), fertig in `mxDone`. Werften: `MRO` plus eigener Hangar `hx(h).mro` (−30 %). AOG-Chance × `mxMult` (Zustand, überfällig ×2). `mxDay` meldet fällige Checks.
- **Umlegen:** `moveLegs(legs,x,b)` baut Auftrags-Legs für Jet `x` neu (Kosten, Zeiten), `applyMove` übernimmt. Bei AOG erzeugt `aogNote` Optionen eigene Jets → Subcharter → Storno (`n.d.alt`, `n.d.legs`). Manuell in der Dispo über `mvjob` (`movable`, `mvSave`).
- **Rückflug zur Basis:** `homeReturn(j)` setzt Marker `stay` mit `hm:1`, `rebuild` legt den Leerflug davor. `askHome(j)` nach jeder Zusage (Meldung Typ `home`, Standard: zurück), `j.autoHome` = immer zurück. `plan` lässt `hm`-Marker vor einem neuen Auftrag weg.
- **Kalkulator-Spalte:** `calcHost` rendert in `#side` (PC rechts, Handy von unten, einklappbar), `closeCalc`, `sideOpen()`.
- **Zoom Umlaufplan:** Stufen `ZL` (Pixel/Stunde), `zlGet`/`zlSet` (localStorage `es-zoom`), `zoomAt` hält die Zeit unter dem Zeiger fest (`ui.zAnchor`, `ui.t0`, `ui.LW`). Strg+Rad und Zwei-Finger-Pinch auf `.bsc`.
- **Tutorial:** Abschnitt `TUTORIAL`, Schritte in `TUT` (`tab`, `sel` zum Hervorheben, `wait` als Bedingung, `act` = Mitmach-Schritt, `run` = Zeit darf laufen). Zustand `S.tut={step}`, Start über Startbildschirm oder „?“ (`tutStart`). Hervorhebung `tutHL` läuft nach jedem `draw`. Bild `img/mentor.webp` (Katharina Brenner).
- **Sales & Charter:** `S.staff.sales`, `S.elAuto={on,pct}`; `elAutoTick` bietet Leerflüge 24–96 h vor Abflug an. Gehalt `SALES_SAL` in `crewMonth`.
- **Neujets:** Abschnitt `NEUJETS: LIEFERUNG`. Lieferzeit `LEAD_W` (Wochen je Klasse), Lieferplatz-Angebot `slotOffer` (deterministisch pro Monat, ~30 %, 2–6 Wochen, +5–15 %), Leasing-Bestand `S.lstock` (`stockTick`, monatlich), Überbrückungsjet `bridgeJet` (`j.bridge`, Rate 70 %), bei `deliver` übernimmt der neue Jet Legs, Crew und Buchungen.
- **Einstellungen:** `V.set` (Reiter `set`), `S.homeAsk` (`ask|auto|never`), `ui.lastSave`. Empty-Leg-Zahlen in `S.cur.elOff/el/elExp/elPct/elrev` (GuV `elrev`).
- **Start:** Drei Startjets in `STARTERS` (Phenom 100, Citation M2, HondaJet, Wert ca. 1,5–2 Mio. €, Rest bis 3 Mio. € als Kapital). Firmenname zufällig aus `NM1`/`NM2` (`randName`).
- **Spielstände & Modus:** 3 Plätze (`slot`, `saves`, localStorage `skey(i)`: Platz 1 = `jetsim-save`, sonst `jetsim-save-2/3`), Übersicht `savedInfo`, Auswahl `slotSel`, Löschen `sdel`. `S.mode` `real|game` (seit `S.v`=10, einmal beim Start, danach fest), Faktoren in `MODE`, Zugriff `gm(k)`: `fix` (Gehälter, Gemeinkosten, Hangar, Versicherung, Hubs), `req`, `bud`, `aog`, `cap`. Marktpreise bleiben gleich.
- **Absagen & Vermitteln:** `decl`/`broker` in `ACT` (Karte in der Dispo). Absagen pro Kunde und Woche `C.wdec`, Vermittlungen `S.wk.b` (max. 3 mit Ruf), Kosten `brokerFee` (GuV `broker`), Dankeschön-Anfragen `S.fu` → `weekTick`.
- **Ruf wöchentlich:** `weekTick` (aus `dayTick`, alle 7 Tage): Pünktlichkeitsvergleich ±0,75/0,25, Tendenz `C.wd` (laufend) / `C.wdl` (letzte Woche), `trendTag`. `custMonth` rechnet nur noch `S.rep`.
- **Crew-Entwicklung:** `crewXP` (aus `crewMonth`), `XPN(sk)`=250+50×Sterne, Chance nach Zufriedenheit, Gehaltswunsch als Meldung `raise`. Upgrade `upg`/`canUpg` (FO, 3.000 h, 3 Sterne, `UPG_COST`), fertig in `crewTick` (`m.up`).
- **Icon/PWA:** `img/icon/` (favicon-32, icon-180, 192, 512, 512-maskable), `manifest.webmanifest`.
- **Nachfrage nach Klasse:** `r.c0` = kleinste passende Klasse (Sitze/Reichweite), `r.cls` = Wunschklasse (`wishCls`, Anteile `WCLS` je Kundentyp, lange Strecken +1; bis 40 % der Anfragen nach Klassen der eigenen Flotte; Stammkunden `C.pref`), `r.mkt` = Markt für die Wunschklasse. `mktFor(r,cls)`: kleiner = Preis dieser Klasse (`clsRatio`), größer = Aufpreis `UPG` (Firmen/VIP). `offerEff`/`budOk` normieren mit `clsRatio`, `offerParts` Malus −5 %×Gewicht je Klasse darunter. `plan` liefert `p.cls`, `p.mkt`. Neue Stammkunden je Klasse `clsWin` (5/20/45 pünktliche Flüge, ab Midsize). Nachfrage-Zähler `S.dem`/`demDay` (vorbelegt, täglich ×29/30).
- **Dispo-Hinweis:** `jetScore`/`fitTxt`, Zeile `.br.fit` (grüne Kennung) bzw. `.br.nofit` (grau).
- **Karte:** `vbase`/`vbox`, Ausschnitt `ui.mv`, `mvClamp`, `mvApply` (viewBox direkt, nach 220 ms neu zeichnen), `mvZoom`; Mausrad, Ziehen, Pinch über Pointer-Events am Dokument, Knöpfe `mz`, `view` setzt zurück.
- **Kabine:** Abschnitt `KABINE`. `j.cab={m:{club,single,divan,conf,bed,shw},int,wifi,gal}`, `j.cw` Abnutzung (+1 je 30 Charterstunden). Module `CMODS` (Sitze `s`, Platz `u`, Kosten × `CK[Klasse]`, ab Klasse `min`, Bild), Ausstattung `CEQ`. Platz = `FX.pax`. `cabOf` (Standard `cabDef`), `cabSeats` (→ `spec().pax`), `cabWt` (→ Verbrauch), `cabCmf`/`jCmf` (Komfort), `cabCost`/`cabDays`, `cabMap` (SVG), `cabMonthly` (WLAN, GuV `cab`). Konfigurator `cfgOpen`/`cfgDraw` (Entwurf `ui.cf`), Aktionen `cab`, `cfm`, `cfe`, `cff`, `cfstd` (`S.cstd[f]` für Neujets in `deliver`), `cfgo` → `mxCheck(j,'k',…,{cab,cost,days,fresh})`, fertig in `mxDone`. Kunden: `offerParts` `P.cab` (Gewicht `CW`), `budOk` Aufpreis Firmen/VIP, Konkurrenz-Komfort in `rivalOffer`. Gebrauchtmarkt: `m.cab`, `m.cw`, Datenblatt `dataSheet`.
- **Neuzeichnen:** `draw(0)` pausiert bei Berührung (`ptr`, `ptrT`; Ende über pointerup/pointercancel/touchend/touchcancel, spätestens nach 2 s) und bei fokussiertem Eingabefeld (Listen verlieren den Fokus nach `change`). Live-Tabs (Übersicht, Flotte, Dispo) laufend, übrige alle 4 s. Werte von Feldern mit `id` ohne `data-c` merkt `fvKeep` in `ui.fv` und setzt sie nach dem Neuzeichnen wieder ein (pro Reiter).
- **Spielstand-Kompatibilität:** Bei Strukturänderungen `S.v` erhöhen und `migrate()` erweitern. Alte Spielstände müssen ladbar bleiben.

### Balance (Stand v0.20)

- Crew: max. 13 h Dienst, danach 10 h Ruhe; eigene Crew reicht für 16 Einsatztage pro Person, darüber Freelance (`FREE_DAY` = 1.400 €/Tag/Position).
- Betriebsgemeinkosten: 10.000 € + 4.500 €/Jet + 2.500 €/Pilot im Monat. Crew-Übernachtung: 190 € × Crewgröße × Gebührenfaktor pro Nacht.
- Allgemeine Anfragen pro Tag: `7 + 3,5×Hubs + 1,6×Jets` (max. 55), 18 % Lückenfüller, dazu rund 2,5 Stammkunden-Anfragen am Tag.
- Ausfälle: 0,6 % je Umlauf × `mxMult`, Reparatur 4–16k × (1+0,6×Klasse), Subcharter 105–125 % Markt, Standard bei AOG-Meldung: eigener Jet bzw. Subcharter. Wartungsreserve `s.mnt×0,55`.
- Ziel laut `tools/simulation.js`: Ein Bot, der knapp unter Marktpreis anbietet, verdient mit einem oder zwei Jets im Schnitt etwa 20.000–50.000 € im Monat, mit Ausreißern durch Ausfälle. Deutlich mehr heißt: zu leicht. Spielmodus: etwa das Doppelte. Stand v0.21: kleiner Jet Realistisch ~20–45k, Spiel ~50–90k; Startjet + Legacy 650 schwankt stark (−20k…+80k, großer Check und Subcharter).
- Zeit: 1× = 1 Spielstunde in 15 s.

## Testen

```bash
python3 -m http.server 8765   # im Repo-Ordner
```

Balance prüfen: `node tools/simulation.js` (Spielmodus: `--modus spiel`) (braucht `puppeteer-core` und Chrome, Details im Skriptkopf).

Dazu mit Headless-Chrome (puppeteer-core) testen. `window.__jet` gibt Zugriff auf `S`, `advance`, `plan`, `sendQuote`, `draw` und `ui`.
Bewährt hat sich ein Bot, der über mehrere Spielmonate Angebote abgibt. Dabei prüfen:

- keine JavaScript-Fehler
- keine Überschneidungen im Umlauf (`legs[i].dep >= legs[i-1].arr`) und lückenlose Orte (`legs[i].from === legs[i-1].to`)
- Blockstunden pro Jet und Monatsergebnis plausibel
- Screenshots von Übersicht, Dispo und Kalkulator bei 1440 px und 400 px Breite

## Bilder

- Jets: `img/<familie>.webp`, freigestellt (echte Transparenz), 3/4-Ansicht von vorn, weiß mit champagnergoldenem Zierstreifen, ohne Logos und Schrift.
- GPT liefert manchmal ein **aufgemaltes** Schachbrettmuster statt Transparenz. Dann lieber mit „plain pure white background“ neu erstellen lassen. Weißer Hintergrund lässt sich sauber entfernen.
- Kabinen: `img/kabine-<klasse>.webp`, Szenen: `startscreen`, `hangar`, `fbo-lounge`, `ops-center`.
- Alle 32 Jet-Familien haben ein Bild. Neue Familien: Bild nach `img/<familie>.webp` und in `IMGS` eintragen.
- Kabinen-Module: `img/cab-club|divan|konferenz|bett|galley|dusche.webp` (1200 × 800).
- Kabinen je Klasse über `CAB` (`very-light`, `light`, `midsize`, `super-midsize`, `large`, `ultra-long-range`, `vip-airliner`).

## Ton

- Abschnitt `TON` in `index.html`: Web Audio, startet erst nach dem ersten Klick (`sndInit`), Einstellung in localStorage `es-sound`.
- `sound/buero-1.mp3`, `sound/buero-2.mp3`: Kulisse, abwechselnd ab zufälliger Stelle mit 5 s Überblendung (`bedNext`).
- `sound/flieger.mp3`: bei Abflug eines eigenen Jets von `S.home` (Hook in `depart`), Sperre ca. 3,3 min; nach 8 min ohne Flieger gelegentlich ein fremder.
- Neue Sounds vorher mit ffmpeg kürzen, auf etwa −24 LUFS angleichen, 80 kbps MP3.

## Fahrplan

- **Ideen (von David gewünscht):** Spezialflughäfen (Courchevel, London City, Lugano, Samedan: nur mit geschulten Piloten/passenden Jets, höhere Preise), Jahresabschluss (Steuern, Bilanz, Ranking „Bester Charterbetreiber“, Meilensteine).
- **Vielleicht später:** Treibstoff-Absicherung, Nachtflugverbote und Slots. **Vorerst nicht:** Jet Cards, Owner-Management.
- **B2:** Disponent mit Regeln (Mindestmarge, max. Leerflug, Aufschlag, Ad-hoc, Stammkunden zuerst); Grundsatz aus Flaggschiff: Automatisierung nur mit angestelltem Personal, jede Effizienz-Regel hat auch einen Nachteil. Dazu Kundenbeschwerden, Konjunktur, Fachmagazin-Bewertungen.
- **Später:** Offline-Fähigkeit (Service Worker), Code in `js/` und `css/` aufteilen.
- **Phase 2:** AOC/CAMO (Crews und Wartung sind seit v0.12/v0.13 drin).
- **Phase 3/4:** Feinschliff, Meilensteine, Balancing.
