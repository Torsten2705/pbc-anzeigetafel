# Handoff – PBC Gelnhausen: Anzeigetafel & Turnierbetrieb

Stand: 08.12.2026 (abends). Dieses Dokument fasst Ziel, Entscheidungen, Aufbau und offene
Punkte zusammen, damit die Arbeit jederzeit (auch in einer neuen Claude-Sitzung)
weitergehen kann.

## Worum es geht

Der **PBC Gelnhausen e.V.** (Poolbillard) will eine eigene App statt CueScore:

1. **Anzeigetafel** für Tablets (iPad und Android, Querformat) zum Zählen von
   8-, 9-, 10-Ball und 14.1 endlos.
2. **Turnierbetrieb** wie bei CueScore, aber einfacher: Auslosung, Spiele werden
   automatisch auf das Tablet am freien Tisch geschickt, Ergebnisse laufen zurück
   in den Turnierbaum.
3. **Online-Anmeldung** für Spieler, **öffentliche Ergebnisse**, **OBS-Overlay**
   für Streams.

Der Verein hat **6 Tische mit je einem Tablet**. Gespielt wird nach den
**offiziellen Regeln der DBU** (die für Pool die WPA-Weltregeln übernimmt).

## Links

| Was | Adresse |
|---|---|
| Repository | https://github.com/Torsten2705/pbc-anzeigetafel |
| Anzeigetafel (GitHub Pages) | https://torsten2705.github.io/pbc-anzeigetafel/ |
| Demo Turnierbetrieb (ohne Server, PIN 1234) | https://torsten2705.github.io/pbc-anzeigetafel/demo/ |
| Entwurf Anzeigetafel (Claude-Artifact) | https://claude.ai/artifact/JRuDfdr5GuwZmk1fN5VEET |
| Vollbild-Anzeigetafel (Claude-Artifact) | https://claude.ai/artifact/MpJUC5piaLQURpyRoh1SYm |
| Entwurf Turnierbetrieb (Claude-Artifact) | https://claude.ai/artifact/QuvVakcVJFspcLhhb5a9Ek |
| Präsentation für den Vorstand (16 Folien, Stand 04.12.2026) | https://claude.ai/artifact/3KPhh4h8p66x75by28k1ws |
| Entwurf neue Turnierleitung (04.12.2026, **eingebaut**): Startseite mit Kacheln, eigene PIN je Turnierleiter, Zugänge, TV-Seite `/tv` | https://claude.ai/artifact/SjwqSkvN6DD9NDMT8J7Sbt |
| Alter Entwurf Ligaspieltag (Claude-Artifact, nur Referenz) | https://claude.ai/artifact/7vGVHv3sEjgJePyxrtTDbj |
| Präsentation als PDF | `docs/PBC-Turnier-App-Praesentation.pdf` |
| **Präsentation Tafel, Ligaspieltag, Turnier** (31 Folien, 06.12.2026: Tafel mit/ohne Internet, Ligaspieltag mit Spielbericht und 14.1-Bogen, Turnier am simulierten Nikolaus-Cup) | https://claude.ai/artifact/1LJxWRnD9yRJUTaDKAK2Rd, PDF `docs/PBC-App-Tafel-Liga-Turnier.pdf`, Werkzeuge `docs/medien-werkzeuge/` |
| **Werbevideo „Die PBC-App“** (7 Min., Stimme de-AT-IngridNeural, eigene Musik, Untertitel) | Datei beim Nutzer (62 MB, nicht im Repo), Bau mit `docs/medien-werkzeuge/video/` |
| Anleitung für die ganze App (14 Seiten, mit Links, Kapitel 5 Ligaspieltag) | `docs/Anleitung-PBC-App.pdf` (Quelle `docs/vorlagen/anleitung-pbc-app.html`) |
| Tafel-Kurzanleitung für Mitglieder (2 Seiten, „für 4-Jährige“: Bilder mit rotem Rahmen, mit/ohne Statistik, ohne Internet, 14.1) | `docs/Anleitung-Tafel-kurz.pdf`, Quelle `docs/vorlagen/anleitung-tafel-kurz.html` + Bilder `docs/vorlagen/tafel-bilder/` (Testnamen Anna/Ben/Mia/Tom). PDF mit Chromium `preferCSSPageSize`. Bei sichtbaren Änderungen an der Tafel mit nachziehen. |
| Spielbericht HPBV (leere Vorlage, A4) | `docs/Spielbericht-HPBV-Vorlage.pdf`, online `/spielbericht` |
| Spielbericht 14.1-Endlos (Original-HPBV-Bogen mit Logo) | `docs/Spielbericht-14.1-HPBV-Vorlage.pdf`, online `/bogen141`, ausgefüllt `/bogen141?id=<Partie>&t=<Turnier>` |
| Ligaspieltage: eigene Seite je Mannschaft (nur deren PIN), Vorstand auf /liga/admin | https://pbc.thor27.de/liga/1 … /liga/5, https://pbc.thor27.de/liga/admin |
| Anleitung Tablets (3 Seiten, zum Ausdrucken) | `docs/Anleitung-Tablets.pdf` (Quelle `docs/vorlagen/anleitung-tablets.html`) |
| Links und Zugangsdaten (3 Seiten, ausfüllbare Felder für PIN, Tischschlüssel, Vereins-Code, Konten) | `docs/Links-und-Zugangsdaten-PBC.pdf` (Quelle `docs/vorlagen/zugangsdaten.html`, Bau `python3 docs/vorlagen/zugangsdaten-pdf.py`). **Nur die leere Vorlage ins Repo**, ausgefüllt bleibt sie beim Nutzer (`*ausgefuellt*.pdf` ist in .gitignore). Neue Seiten/Links der App dort nachtragen. |

GitHub Pages muss unter Settings → Pages auf Branch `main`, Ordner `/ (root)`
stehen. Ob das schon eingeschaltet ist, war beim Schreiben nicht geprüft.

## Getroffene Entscheidungen

| Thema | Entscheidung |
|---|---|
| Design | Vereinsfarben aus dem Logo: Blau `#156EBA`, Weiß, dunkles Nachtblau `#071629`. Logo = Wappen mit Löwe und 8er-Kugel (aus Facebook-Screenshot ausgeschnitten, **nur ~130 px, unscharf** – Original fehlt noch). Schriften Saira Condensed (Zahlen/Überschriften) und Barlow (Text), lokal eingebunden. |
| Anzeigetafel 8/9/10-Ball | Winnerbreak oder Wechselbreak umschaltbar, Race to je Spieler einstellbar, Namen direkt auf der Tafel änderbar. 9/10-Ball: 3 Fouls in Folge = Rack verloren, Warnung nach dem 2. (8-Ball ohne diese Regel). |
| Anzeigetafel 14.1 | **Eingabe der Kugeln, die noch auf dem Tisch liegen** (nicht jede Kugel einzeln). Taste „1 · Neuaufbau“ schreibt gut und baut neu auf, Spieler spielt weiter. Höhere Zahl als „jetzt“ = Neuaufbau wurde vergessen, wird mitgerechnet. Fouls: −1, 3. Foul in Folge zusätzlich −15 und neu aufbauen, Break-Foul −2 (zählt nicht als Foul in Folge, Gegner wählt Tisch übernehmen oder neu eröffnen). |
| Turniermodi | **Gruppen + K.-o.** (fehlende Plätze füllen die besten Dritten), **Doppel-K.-o. bis zu den letzten 8** (ab 9 Spielern), **Doppel-K.-o. bis zum Finale**, einfaches K.-o., **Sudden Death**. |
| Ergebnisbestätigung | **Beide Spieler bestätigen am Tisch-Tablet** mit ihrem Namen. |
| Spielernamen | kommen aus dem Turnierbaum bzw. aus der Online-Anmeldung. |
| Server | **kleiner Mietserver** (Hetzner/netcup, ~5–7 €/Monat), Docker Compose + Caddy (automatisches HTTPS). |
| Öffentlichkeit | Ergebnisse sind öffentlich einsehbar. Bei der Anmeldung ist Name + Verein öffentlich, Kontakt nur für die Turnierleitung. |
| Trennung | **Nichts davon gehört ins Repository `thor`** (Arbeitsprojekt). Alles liegt in `pbc-anzeigetafel`. |

## Aufbau des Repositorys

```
/                     Anzeigetafel (statisch, läuft auf GitHub Pages oder nginx-Container)
  index.html          komplette Tafel (HTML/CSS/JS in einer Datei)
  sw.js               Offline-Cache (VERSION hochzählen bei Änderungen)
  Dockerfile, nginx.conf, docker-compose.yml   optionaler eigener Container
/server               Turnierbetrieb (Node.js 22, einzige Abhängigkeit: ws)
  src/engine.js       Turnierlogik: Auslosung, K.-o., Doppel-K.-o. bis 8, Gruppen,
                      Tabellen, Freilose, Tischzuteilung, Aktionen vom Tablet
  src/signups.js      Online-Anmeldung ohne Konto (Ausschreibungen, Abmelde-Code, Löschfrist)
  src/server.js       HTTP + WebSocket, Zustand in data/stand.json, PIN-Schutz
  src/streams.js      YouTube-Links je Tisch → Video-IDs
  src/liga.js, liga-data.json   Ligaspieltage (HPBV): Spielplan, Aufstellung, Wertung
  src/captains.js, src/staff.js   Spielführer-PINs bzw. eigene PINs der Turnierleitung (Dateien in data/)
  public/             Seiten: index (Ergebnisse), leitung (Startseite + Leitung), tv, tisch, overlay, live, anmeldung,
                      tafel/ (Kopie der Anzeigetafel), assets/ (CSS, client.js, Schriften, Logo)
  test/               engine.test.js (765 Zufallsturniere, Shot Clock), liga.test.js, server.test.js (WebSocket-Ablauf)
  tools/build-demo.js baut /demo
  Dockerfile, docker-compose.yml, Caddyfile, .env.example, README.md
/demo                 automatisch erzeugt: alle Seiten mit Browser-„Server“ (nicht von Hand ändern)
```

### Wichtige Abläufe

- **Zustand** ist ein JSON-Objekt `{ current, archive[], signups[], streams, liga }`. Jede
  Änderung wird komplett per WebSocket an alle Geräte geschickt.
- **Nachrichten** an den Server: `auth`, `admin` (mit PIN), `table` (vom
  Tisch-Tablet, optional mit `TABLE_KEY`), `signup`, `signupCancel`.
- **Match-Status:** `pending → ready → called (am Tisch aufgerufen) → live →
  confirm → done`. Freilose lösen sich in `resolve()` automatisch auf.
- **Tischzuteilung** in `assignTables()`: freie, nicht gesperrte Tische bekommen
  das spielbereite Spiel mit der kleinsten Priorität, kein Spieler doppelt.
- **Gruppentabelle:** Siege, bei genau zwei Punktgleichen direkter Vergleich,
  dann Rack-Differenz, dann gewonnene Racks. **Noch gegen die DBU-Sportordnung prüfen.**
- **K.-o. nach Gruppen:** Kreuzspiele A1–B2, B1–A2 …, wenn es genau aufgeht; sonst Setzliste nach Leistung,
  aufgefüllt mit den besten Dritten (Abschnitt „Gruppen – mit den besten Dritten auffüllen“).

### Befehle

Node.js ist auf dem Mac des Nutzers seit 02.12.2026 über Homebrew installiert
(`/opt/homebrew/bin/node`, ggf. `export PATH=/opt/homebrew/bin:$PATH`).


```
cd server
npm install
ADMIN_PIN=123456 npm start      # http://localhost:3000
npm test                        # Turnierlogik + Server-Ablauf
node tools/build-demo.js        # Demo neu bauen (nach Änderungen an public/ oder src/)
```

Nach Änderungen an der Anzeigetafel (`/index.html`) auch die Kopie in
`server/public/tafel/` aktualisieren.

## ZUR ENTSCHEIDUNG beim Nutzer (12.12.2026): Monitor-App für Fernseher-Sticks

- Wunsch: Monitore im Heim zeigen fest ihren Tisch. Vorhanden sind nur alte Chromecasts ohne
  Fernbedienung (können keine Apps). Nutzer tendiert zu **Weg 2**: neue Sticks mit Fernbedienung
  (Chromecast mit Google TV gebraucht, Xiaomi TV Stick 4K oder Fire TV Stick) für **6 Tische**,
  Kauf klärt er noch. Noch **nicht bauen**, bis er Bescheid gibt.
- Entwurf (gezeigt): https://claude.ai/artifact/RGXHXHaVZTTaAFtCtCjdrm – eine App „PBC Monitor“
  (Android-TV-WebView, kein TWA, da auf Google TV/Fire TV kein Chrome), Tischwahl per Fernbedienung
  (Tisch 1–6, Alle Tische, Turnierbaum), gemerkt, Autostart nach Einschalten, Bildschirm wach,
  2× Zurück = neu wählen. Inhalt bleibt `/monitor?tisch=N` bzw. `/tv` vom Server. Signieren wie TM Scorer.
- Weg 1 (verworfen, falls doch nötig): alte Chromecasts per `catt cast_site` vom Vereins-PC
  (DashCast-Empfänger; der Server sendet keine X-Frame-Options, Einbetten geht).

## Stand 12.12.2026: Mitglieder tragen sich am Tablet selbst ein (Wunsch des Nutzers)

Grund: Manche Mitglieder stehen nicht im Mannschaftspass, also nicht in der Vereinsliste.
- Tafel: Wer einen vollen Namen (mind. 2 Wörter) tippt, der nicht in der Liste steht, bekommt
  im Vorschlag „+ „Name“ als Vereinsmitglied eintragen“ (nur mit Server und Vereins-Code/TABLE_KEY).
  Rückfrage-Toast „Ja, ich bin Mitglied“ (Aktionen `memNewAsk`/`memNewNo`/`memNewYes`, `memNewSend`).
  Danach ist der Name gewählt und zählt sofort für die Statistik. SW `pbc-tafel-34`.
- Server: `POST /api/verein/neu` `{code|key, name, src}` → `verein.selfAdd`. Name wird geprüft
  (Vor- und Nachname), vorhandene Namen werden wiederverwendet, vom Vorstand entfernte Namen
  werden abgelehnt. Grenze: 10 neue Namen pro Tag und IP (alle Tablets im Heim teilen eine IP).
- Neue Einträge tragen `fresh:true`; `/verein` zeigt sie oben als „Neu am Tablet eingetragen“
  mit Umbenennen, „Passt“ (`vereinOk`, löscht `fresh`) und Entfernen.
- `/verein` geht jetzt auch für Sportwarte mit Liga-Recht (`who:'liga'` beim Anmelden);
  „Neuen Code erzeugen“ (`vereinCode`) bleibt nur für den Vorstand (Admin-PIN).

## Stand 11.12.2026: Sportwart – Turniere und Ligaspieltage aller Mannschaften (Wunsch des Nutzers)

- Personen der Turnierleitung (Zugänge) haben jetzt ein Recht **„Liga“** (`staff.js` Feld `liga`, Admin-Aktion
  `staffLiga`, Knopf „Liga: ja/nein“ in Zugänge, Tag „+ Ligaspieltage“). Damit darf z. B. der Sportwart neben den
  Turnieren die Spieltage **aller Mannschaften** leiten und ändern.
- Anmeldung: in der Leitung erscheint oben „Ligaspieltage ↗“ (Knopf `toLiga`, legt PIN nur für die Sitzung ab) →
  `/liga/admin`. Dort gilt Admin-PIN **oder** die eigene (selbst gewählte) PIN einer Person mit Liga-Recht
  (`ligaWho` → Rolle `sport`). Mit Personen-ID (`s…`) wird gezielt geprüft.
- Rolle `sport` auf der Ligaseite: wie Admin für alle Spieltage (`admin()`), aber **keine Spielführer-PINs**
  (`boss()`/`ligaPins` nur Admin) und keine eigene PIN-Änderung dort (in der Leitung ändern).
- Zugänge, Vereinsliste und Jackpot-Korrektur bleiben beim Admin. Demo: Erika Beispiel (200100) hat Liga-Recht.
- Server-Test deckt ab: ohne Recht abgelehnt, mit Recht Spieltage für g1 und g4, keine PINs, Recht wieder weg.

## Stand 11.12.2026: Turnierkasse mit Jackpot (Wunsch des Nutzers)

- Reiter **„Kasse“** in der Leitung (`server/public/leitung.html`, `kasseView`), Logik in `server/src/kasse.js`,
  Tests `server/test/kasse.test.js`. Für jeden mit Leitungs-PIN; nur der Admin darf den Jackpot-Stand von Hand setzen.
- Regeln des Vereins: Startgeld **15 €**, davon **2 €** je zahlendem Spieler in den Jackpot (beides änderbar bis zur
  Auslosung). Der Rest wird **voll ausgespielt: 40 / 30 / 15 / 15 %** (Platz 1, 2, 3, 3), ganze Euro, Cent-Rest an Platz 1.
  Es zählen nur abgehakte (bezahlte) Spieler, Freilos nie.
- **Ablauf (Korrektur des Nutzers):** erst kassieren, dann auslosen. Ohne laufendes Turnier führt die Kasse eine
  eigene Liste `state.kasseNext` (`names`, `paid`, `fee`, `jp`, `round`): Namen eintragen, aus einer Anmeldung oder aus
  „Neues Turnier“ holen, abhaken, ✕ streicht. „Bezahlte ins Turnier übernehmen“ schreibt nur die Abgehakten in das
  Formular „Neues Turnier“. Beim Auslosen (`create`) übernimmt `KA.attach` Häkchen und Startgeld ins Turnier.
  Solange ein (auch fertiges) Turnier nicht beendet ist, zeigt die Kasse dieses Turnier (Hinweis „Turnier beenden“).
  Aktionen dazu: `kasseNames`, `kasseNameDel`; Knöpfe `kaAdd`, `kaDel`, `kaFromSu`, `kaFromForm`, `kaToForm`.
- Jackpot: je volle **50 €** wird ein zahlender Spieler gezogen; Jackpot-Spiel ist immer **9-Ball an–aus**.
  Ergebnis „hat geknackt“ (Gewinner) oder „Nicht geknackt“, mit Rückgängig. Geknackt → nächster Jackpot **50 €**
  (die ersten 50 € gibt immer der Verein), sonst der ganze Betrag. Start beim Einführen: **300 €**.
- Speicherung: `state.jackpot = {amount, log}` turnierübergreifend in stand.json, je Turnier `t.kasse`
  (`fee, jp, paid, round, draw`). **Nicht öffentlich:** `KA.publicTournament` entfernt `kasse` aus WebSocket-Stand,
  `/api/stand` und `/api/turnier/:id` (Server-Test prüft das).
- Aktionen (alle eindeutig, `seiten.test.js` prüft jetzt auch doppelte `if(a==='…')`): Server `kasse`, `kassePaid`,
  `kasseAllPaid`, `kasseFee`, `kasseRound`, `kasseDraw`, `kasseDrawReset`, `kasseResult`, `kasseResultUndo`,
  `kasseJackpotSet`; Knöpfe in der Leitung `kaPaid`, `kaAllPaid`, `kaFee`, `kaRound`, `kaDraw`, `kaDrawReset`,
  `kaResult`, `kaResultUndo`, `kaJpSet`. Demo kann alles (build-demo lädt kasse.js).
- Handbuch Kap. 4 E (Kasse), Tablets/Zugänge jetzt F/G und kürzer, 14 Seiten.

## Stand 11.12.2026: Livestream – OBS-Paket für 3 Tische (Wunsch des Nutzers)
- Ausstattung laut Nutzer: **Windows-Rechner** im Vereinsheim, **3 Logitech-Kameras über den Tischen, per USB am
  Rechner** (Modell und Prozessor/RAM noch nicht genannt). Drucker im Vereinsheim: HP OfficeJet (vermutlich 6950),
  druckt per WLAN/AirPrint/Mopria ohne Treiber (dem Nutzer erklärt).
- YouTube-Kanal: legt der Nutzer mit dem Vereins-Google-Konto an (Livestreaming-Freischaltung bis 24 h),
  je Tisch ein wiederverwendbarer Streamschlüssel „Tisch 1–3“. **Schlüssel nie ins Repo oder in den Chat.**
- **`stream/obs-paket/`**: `einrichten.ps1` (PowerShell 5.1/7, UTF-8 mit BOM) legt in `%APPDATA%\obs-studio\basic`
  je Tisch Profil `Tisch N` (YouTube RTMPS, 720p30 3000 kbit/s bzw. `-Aufloesung 1080` 5000 kbit/s, Encoder
  automatisch nach Grafikchip qsv/nvenc/amd/x264, Reconnect) und Szenensammlung `Tisch N` (dshow-Kamera MJPEG,
  Browserquelle `/overlay?tisch=N` 1920×1080) an und fragt die Schlüssel verdeckt ab (leer = alten behalten,
  vorhandene Szenen bleiben, damit die Kamerawahl erhalten bleibt). `Streams-starten.bat [Anzahl]` startet je
  Tisch `obs64.exe --multi --disable-shutdown-check --profile/--collection "Tisch N" --startstreaming` (8 s Abstand),
  `Streams-beenden.bat` schließt alle. `LIESMICH.txt` = Schritt-für-Schritt (YouTube, Einrichtung, Kamera zuordnen,
  Probelauf, Turniertag).
- Geprüft hier mit OBS 30.0.2 (Linux, Xvfb) und pwsh 7: Profil und Szene werden geladen (Ausgabe 1280×720,
  beide Quellen in der Szene; dshow/Browser gibt es unter Linux nicht), `--startstreaming` startet x264 und
  verbindet zu `rtmps://a.rtmps.youtube.com:443/live2`. **Nicht getestet unter Windows.**
- YouTube: Für mehrere gleichzeitige Streams am Turniertag je Tisch einen Stream planen (Schlüssel „Tisch N“,
  automatisch starten/beenden) und die Links in der Leitung eintragen. **Idee/offen:** Das könnte der Server über die
  YouTube-API selbst erledigen („Streams vorbereiten“ legt 3 Broadcasts an und trägt die Links ein; braucht ein
  Google-Cloud-Projekt mit OAuth für den Vereinskanal). Nutzer noch nicht gefragt.
- Doku: Handbuch Kap. 7 (OBS-Paket), Vorstand-Präsentation v49 (Folie monitore).

## Stand 11.12.2026: Ligaseiten je Mannschaft, Heim-Aufstellung verdeckt (Wunsch des Nutzers, „dringend“)
Nutzer: „jede Mannschaft nur ihren Spielplan sieht und auch nur diesen durch ihre eigene Pin öffnen kann … aus der
Seite der Leitung rausnehmen … die ersten vier Namen (Heim trägt zuerst ein) durch Sternchen ausgeblendet, erst
sichtbar, wenn die Gegner auch eingetragen haben“. Entwurf (Artifact GTHiTus4JG7278H4Gdm7qz) bestätigt:
Admin auf /liga/admin, Verdecken in **beiden Durchgängen**, Adresse = Mannschaftsnummer (3. und 4. in derselben
Landesliga haben getrennte Seiten).
- **Adressen:** `/liga/1` … `/liga/5` (= g1…g5) und `/liga/admin` (ROUTES in server.js, /liga/1–9 vorbereitet).
  Demo: `liga.html?m=2` bzw. `?m=admin` (`PBC.link('/liga/2')` macht das). Auf einer Mannschaftsseite gilt nur
  deren PIN (auch die Admin-PIN wird dort abgelehnt), auf /liga/admin nur die Admin-PIN. `/liga` ohne Nummer zeigt
  keine Mannschaften, nur „Eigene Adresse nutzen“ (mit gespeicherter Anmeldung → Weiterleitung zur eigenen Seite).
- **Leitung:** Startseite nur noch die Kachel „Turniere“, Admin-Menü ohne „Ligaspieltage ↗“, „← Leitung“ erscheint
  auf den Ligaseiten nicht mehr. Alte Links `/leitung?team=g2` leiten auf `/liga/2`; `?team=…&neu=1` (Start-PIN
  tauschen / „PIN ändern“) läuft weiter über das PIN-Feld der Leitung und springt danach auf die eigene Ligaseite.
  „Zugänge“ → „Link kopieren“ gibt jetzt `/liga/N`.
- **Verdeckte Aufstellung** (`lineupHome/lineupGuest/publicView` in liga.js): Aktion `ligaLineupHome` speichert
  Heimnamen + Tische in `d.hidden` (nur auf dem Server); `ligaLineup` (Gast) geht nur, wenn `d.hidden` für den
  Durchgang da ist, nimmt Heimnamen/Tische daraus, prüft alles wie bisher und deckt auf. `ligaLineupHomeReset`
  (in liga.html nur nach erneuter PIN-Eingabe) verwirft die verdeckte Heim-Aufstellung ohne sie zu zeigen.
  `publicView` entfernt die Namen aus dem öffentlichen Stand (WebSocket, /api/stand, Demo) → Fernseher, Monitore,
  Live-Seite, Tablets und die Ligaseite selbst zeigen ●●●●●●. Verdeckt vorgemerkte Tische zählen in der
  Tischauswahl anderer Mannschaften als „vorgemerkt“.
- Tests: liga.test.js (Ablauf, Fehler, Reset, publicView), server.test.js (/liga/2, /liga/admin, /api/stand ohne
  Namen). Browser-Test gegen Testserver bestanden (fremde PIN abgelehnt, nur eigener Spielplan, verdeckt → aufgedeckt).
- Doku: Handbuch Kap. 4/5 (14 Seiten, neues Bild `deck-img/liga-verdeckt.png`), Zugangsdaten (Links /liga/1…5 und
  /liga/admin), Vorstand-Präsentation v48 (Folien liga, leitung), Präsentation Tafel/Liga/Turnier v17 (Folien
  liga-start mit Bild liga-login, liga-aufstellung mit Bild liga-verdeckt, links). sim/g-liga.js auf den neuen
  Ablauf umgestellt.
- **Nach dem Deploy den Spielführern ihre neuen Links geben** (pbc.thor27.de/liga/1 … /5); PINs bleiben gleich.

## ZUR ENTSCHEIDUNG beim Nutzer (10.12.2026): App für andere Vereine (iPhone/iPad und Android)

Ziel des Nutzers: Die **Offline-Tafel** („TM Scorer Offline“, neutral) auch **anderen Vereinen** zugänglich machen,
auch auf Apple-Geräten. (Die Vereins-Tablets des PBC sind alle Android und laufen mit TM Scorer – darum geht es nicht.)
Der Nutzer überlegt noch – **nichts davon ist begonnen.** Vor dem Start nachfragen, welcher Weg und auf wen das Konto läuft.

**Mein Vorschlag (so dem Nutzer erklärt):**
1. **Sofort, kostenlos: Web-Version der Offline-Tafel** unter eigener neutraler Adresse (z. B. `pbc.thor27.de/offline/tafel`),
   Safari → „Zum Home-Bildschirm“, läuft danach ohne Internet (Service Worker). Kein Konto, keine Gebühr.
   Grenze: gleiche Domain wie der Verein (Startseite von Hand erreichbar).
2. **Richtig: in beide öffentlichen Stores** (für fremde Vereine am einfachsten: suchen, installieren, Updates automatisch).
   - **Apple App Store:** Entwicklerkonto 99 €/Jahr, Bau/Upload auf dem Mac des Nutzers mit Xcode (ich bereite das
     iOS-Projekt vor: WKWebView mit mitgelieferter Tafel wie `android-offline/`, er signiert/lädt hoch, TestFlight zum Testen),
     App-Prüfung 1–3 Tage. Reine Web-Hüllen lehnt Apple oft ab (Richtlinie 4.2) – die Offline-Tafel steckt komplett in der
     App, daher gute Chancen; den Online-TM-Scorer eher nicht.
   - **Google Play:** 25 € einmalig. Neues **privates** Konto: nach meinem Stand erst 14 Tage geschlossener Test mit mind.
     12 Testern (z. B. Vereinsmitglieder), dann öffentlich. Mit **Organisationskonto** entfällt das.
   - APK über `/offline` kann daneben bleiben.
3. **Vor dem Kontoanlegen klären:**
   - **Name wird öffentlich:** Privates Konto → voller Name des Nutzers als Anbieter (Google teils auch Adresse).
     Der Nutzer behandelt seinen Namen als privat → eher Konto auf **den Verein** (braucht kostenlose **D-U-N-S-Nummer**,
     dauert Tage bis Wochen).
   - **Datenschutzerklärung** für die App nötig (einfach: die Offline-App sammelt keine Daten) – schreibe ich.
   - Store-Name besser **„TM Scorer – Billard Anzeigetafel“** (Suche).

**Andere Apple-Wege (besprochen, für dieses Ziel weniger passend):** TestFlight (bis 10.000 per Link, Builds laufen nach
90 Tagen ab), Ad-hoc (max. 100 registrierte Geräte/Jahr), „nicht gelistete App“ (im Store, nur per Link auffindbar, eigene
Beantragung, gleiche Prüfung), EU-Alternativ-Stores/Web-Distribution (AltStore PAL u. a.; Web-Distribution mit Bedingungen,
die ein Verein kaum erfüllt – Regeln ändern sich, vor einer Empfehlung aktuell nachlesen). Kein APK-artiges Installieren bei Apple.

## Stand 10.12.2026: FEHLER behoben – 14.1-Kugeltasten der Tafel taten nichts (Meldung des Nutzers)

- Ursache: Mit „Namen eintippen“ (Commit 0d12503) kam eine zweite Aktion `pick` (Namensvorschlag) ins Objekt `A` der
  Tafel und überschrieb die 14.1-Aktion `pick` (Kugel „liegen noch“). Die Kugel-/Zahlentasten markierten nichts mehr.
  Betroffen nur die **Tafel** (Training/Freundschaftsspiel), nicht das Turnier-/Liga-Tablet (`tisch.html`, eigene Logik).
- Behoben: Namensvorschlag heißt jetzt `pickName`. Neuer Test `server/test/seiten.test.js` (in `npm test`) prüft, dass
  im Aktions-Objekt der Seiten kein Name doppelt vorkommt (schlägt mit dem alten Stand nachweislich an).
  Browsertest: Kugel 10 + „Fehler“ → 5 Punkte, Namensvorschläge gehen weiter. Offline-App neu (`APP_VERSION 4`). SW `pbc-tafel-33`.

## Stand 10.12.2026: Neues Wappen aus dem Logopaket des Nutzers

- Der Nutzer hat ein **Logopaket** geschickt (Nachzeichnung vom 20.09.2026: SVG/PDF/EPS als echte Vektoren, Raster
  6000 px; laut BITTE_LESEN mit KI-Bildwerkzeug rekonstruiert, Details und Blau #217CAA nur angenähert).
  Im Repo nur die Master-Vektoren `docs/wappen/PBC_Gelnhausen.svg` und `.pdf`; das ganze Paket (PSD 144 MB, BMP 108 MB)
  bleibt beim Nutzer.
- Daraus erzeugt (aus der transparenten 6000-px-PNG, auf das Wappen zugeschnitten, quadratisch):
  `logo.png` 768 px (Hauptordner, `server/public/assets/`, `server/public/tafel/`) und die Symbole
  `icon-512/192`, `apple-touch-icon` (weißer Grund, Wappen 86 %) in `icons/`, `assets/`, `tafel/icons/`.
  Dateinamen unverändert → keine Seite musste geändert werden. SW `pbc-tafel-31`.
- **3D-Wappen (Wunsch des Nutzers, Variante „C · leicht nach rechts“):** `logo.png` hat jetzt eine eingerechnete Prägung
  (Licht oben links) und ist perspektivisch leicht nach rechts geneigt (20°, rechte Seite nach hinten, NICHT gedreht).
  Erzeugt mit `python3 -I docs/wappen/wappen-3d.py <transparente 6000-px-PNG aus dem Logopaket> <ziel.png>`.
  Dazu kräftigerer Schatten per CSS in allen Kopfzeilen (`app.css`, Tafel, `tisch.html`, `monitor.html`, `tv.html`):
  `drop-shadow(0 1px 0 rgba(255,255,255,.35)) drop-shadow(0 2px 2px rgba(0,0,0,.35)) drop-shadow(0 6px 7px rgba(0,0,0,.45))`.
  Symbole (Startbildschirm/Browser) bleiben flach und gerade. Präsentationen: Assets `e60bba00…` (v16) und `9dd1092f…` (v47).
  SW `pbc-tafel-32`.
- Nachgezogen: Handbuch (14), Anleitung Tablets (3), Kurzanleitung (2), Zugangsdaten (4), beide Präsentationen
  (PDF + Artifacts: Tafel/Liga/Turnier v15 mit Asset `a56c051c…`, Vorstand v46 mit Asset `72160fe2…`).
  **Nicht** erneuert: ältere Bildschirmfotos in Anleitungen/Präsentation und die Videos (zeigen klein noch das alte Wappen).
- Aufgeräumt: `entwuerfe/` (alter Ligaspieltag-Entwurf) und ungenutzte Testbilder `server/public/grp-*.png` gelöscht.
  Offen beim Nutzer: Wird die GitHub-Pages-Kopie im Hauptordner (index.html, sw.js, icons, fonts, Dockerfile, nginx.conf,
  docker-compose.yml) noch gebraucht? Bis dahin weiter pflegen.

## Stand 10.12.2026: Revanche und Tastatur weg nach dem letzten Namen (Foto des Nutzers)

- Siegerbild der Tafel: neuer Knopf **„Revanche“** (bei 14.1-Training „Nochmal“) zwischen „Letzten Punkt zurück“ und
  „Neues Spiel“: gleiche Spieler (auch Vereinsspieler-Auswahl, Doppel) und Einstellungen, sofort 0:0 im Spiel.
  Erster Anstoß wechselt zum anderen (`S.first` 0↔1; „Ausstoßen“ bleibt). „Neues Spiel“ leert weiterhin die Namen.
- Namensfelder: Vorschlag antippen oder Enter („Weiter“/„Fertig“ über `enterkeyhint`) springt ins nächste **leere**
  Namensfeld; ist keins mehr leer, `blur()` → Bildschirmtastatur verschwindet (`nameNext`, `nameHints`).
- Kurzanleitung Schritt 7 (neues Bild `ende.jpg` mit drei Knöpfen), Handbuch, Präsentation (Notiz, Artifact v14).
  Offline-App neu gebaut (`APP_VERSION 3`). SW `pbc-tafel-30`. Browsertest, nicht am Gerät.

## Stand 10.12.2026: App-Start mit leerer Tafel (Wunsch des Nutzers, Variante b)

- Beim Laden der Tafel (nach dem Wiederherstellen aus localStorage): Ist **keine Partie mehr am Laufen**
  (nicht im Spielbildschirm oder Sieger fest), werden Namen (auch Doppel), Vereinsspieler-Auswahl, erster Anstoß und
  Spielstand geleert, Bildschirm „Spiel wählen“. Eine laufende Partie geht nach dem Neustart weiter. Spielart, Race to,
  Anstoß-Regel, Shot-Clock und Vereinsdaten bleiben. Gilt auch für die Offline-App (jetzt `APP_VERSION 2`). SW `pbc-tafel-29`.

## Stand 10.12.2026: Namensvorschläge nicht mehr unter der Tastatur (Foto des Nutzers)

- Auf dem Tablet lag die Bildschirmtastatur über der Vorschlagsliste. `sugPlace()` in `tafel/index.html` misst über
  `visualViewport` den sichtbaren Bereich: Ist unten zu wenig Platz und oben mehr, klappt die Liste **nach oben** auf
  (Klasse `.up`). Die Liste ist dabei `position:fixed` (sonst schnitt die Karte sie ab), Höhe begrenzt, scrollbar; bei
  Größenänderung (Tastatur kommt/geht) wird neu gesetzt. Browsertest mit simulierter Tastatur, nicht am Gerät. SW `pbc-tafel-28`.

## Stand 10.12.2026: Offline-App „TM Scorer Offline“ (Wunsch des Nutzers)

- Eigene APK nur mit der Anzeigetafel, **ganz ohne Internet** und ohne Tisch: Projekt `android-offline/`
  (Paket `de.pbcgelnhausen.tafel.offline`, WebView, **keine** Internet-Berechtigung, Vollbild, quer, Bildschirm bleibt an,
  Zurück-Taste schickt nur in den Hintergrund, Logo-Auswahl über die Galerie). Beim Bauen kopiert Gradle
  `server/public/tafel/index.html` + `fonts/` nach `assets/tafel/` (kein Logo, keine Vereinssymbole) und öffnet sie als file://.
- Tafel erkennt das über `OFFLINE` (file://): **neutral** (Wunsch des Nutzers: keine Namen, sonst nichts) – kein Vereinsname,
  kein Tisch, kein Logo, Farbvorschläge ohne „PBC“, kein Vereins-Code/Statistik, Einstellungen ohne PIN (wie NOSRV).
- Symbol grün mit „TM / OFFLINE“ (`android/werkzeuge/symbole.js`). Gleicher Signierschlüssel wie TM Scorer.
- Bauen: in `android-offline/` wie bei `android/` (`local.properties`, `PBC_KEYSTORE_PROPS=… gradle assembleRelease`),
  APK nach `server/public/offline/tm-scorer-offline.apk`. **Keine Doku dafür** (Wunsch des Nutzers).
- **Eigener Ablageort** (Wunsch des Nutzers, damit Empfänger nicht auf die Vollversion kommen): neutrale Seite
  **`/offline`** (`server/public/offline/index.html`, ohne Vereinsname, ohne Links, noindex), nirgends verlinkt,
  **nicht** auf `/apps`. Symbol `offline/symbol.png`. build-demo lässt `offline/` weg.
- Tafel-Änderungen kommen dort NICHT automatisch an: bei Bedarf `APP_VERSION` in `android-offline/app/build.gradle`
  erhöhen, neu bauen, APK ersetzen. Getestet nur im Browser (file://), noch nicht auf einem echten Gerät.

## Stand 10.12.2026: Viertelfinale ohne Wiederholung (Wunsch des Nutzers)

- Doppel-K.-o. bis zu den letzten 8: Das Viertelfinale wird erst gepaart, wenn alle 8 feststehen (`pairQf` in
  engine.js, `t.qf`/`t.qfPaired`). Je ein Spieler der Gewinnerrunde gegen einen der Verliererrunde; unter allen
  24 Zuordnungen die mit den wenigsten Wiederholungen früherer Spiele, bei Gleichstand die geplante. Rein aus dem
  Zustand berechnet (Tablets ohne WLAN rechnen gleich). Alte, schon gefüllte Turniere bleiben unverändert.
- Test: 300 zufällige Turniere (9–32 Spieler), nie eine vermeidbare Wiederholung.
- **Gruppen → K.-o.** (`pairQfAny`, `t.qfAny`): Das Viertelfinale (egal ob 1., 2. oder 3. K.-o.-Runde) wird gepaart,
  sobald alle 8 feststehen: niemand gegen einen früheren Gegner (Gruppe oder K.-o.); unter allen 2520 Aufteilungen
  die mit den wenigsten Wiederholungen, dann den wenigsten Änderungen am geplanten Baum (Kreuzspiele bleiben, wenn
  möglich). Freilose bleiben an ihrem Platz. Test mit 200 Gruppenturnieren.

## Stand 10.12.2026: Namen eintippen mit Vorschlägen (Wunsch des Nutzers)

- **„Neues Spiel“/„Neues Training“ nach Spielende** (Aktion `newGame`): Namen, Vereinsspieler-Auswahl,
  Doppelpartner und Spielstand werden geleert, Erster Anstoß zurück auf Heim; Spielart und Race to bleiben.
  Das Zahnrad mitten im Spiel (`goSetup`) lässt alles stehen. SW `pbc-tafel-26`.

- Tafel-Einstellungen: statt Auswahlliste + Freitextfeld ein Feld je Spieler („Heim – Namen eintippen“).
  Nach den ersten Buchstaben erscheinen passende Vereinsspieler (Wortanfang von Vor-/Nachname zuerst,
  Umlaute egal, schon gewählte ausgeblendet, max. 6); Antippen übernimmt, grüner Haken = Vereinsspieler.
  Sonst „Kein Vereinsspieler – der Name wird so übernommen“. Auch für den Doppelpartner. Haken verschwindet
  sofort beim Umtippen. SW `pbc-tafel-25`.
- Nachgezogen: Anleitungsvideo Schritt 2 (jetzt 3:41), Kurzanleitung Tafel (neues Bild `tafel-bilder/namen.jpg`),
  Handbuch (Vereinsstatistik), Präsentation Tafel/Liga/Turnier (Folie tafel-start, Artifact Version 11).

## Stand 10.12.2026: Anleitungsvideo für Spieler (Wunsch des Nutzers)

- „TM Scorer – So geht's“, 3:36 Min., für Spieler von 5 bis 80: App öffnen, Spiel und Namen, Race to,
  Zählen/Rückgängig, Gewonnen, Turnier (Ausstoßen, Bestätigen), Ligaspieltag, Anmelden
  (**pbc.thor27.de/anmeldung**), Spielstände live (**pbc.thor27.de**; Streams/Facebook bewusst nicht erwähnt),
  Hilfe, Updates (kommen meist von selbst, ab und zu „Neue App-Version verfügbar“ → neu installieren).
- Finger zeigt jeden Tipp, Goldrahmen, große eingebrannte Untertitel, Tanja −4 %, ruhige Musik.
- Datei `TM-Scorer-Anleitung.mp4` nur beim Nutzer. Werkzeuge `docs/medien-werkzeuge/video3/` (LIESMICH.md).
  Entwurf/Artifact: https://claude.ai/artifact/Xvabbtf5P2GqF9gy8ziKkU

## Stand 10.12.2026: Neues Werbevideo „TM Scorer“ (Wunsch des Nutzers)

- 1:37 Min., 1920×1080, 30 fps: Intro mit Anstoß und Wappen-Druckwelle, Aufhänger, Tafel, automatischer
  Wechsel, Turnierbaum, Liga, Live, Statistik, Schluss. Stimme **Tanja** (de-DE-TanjaNeural, vom Nutzer aus
  sechs Hörproben gewählt), selbst erzeugte Musik und Effekte, Untertitelspur, Lautheit −14 LUFS.
- Datei `TM-Scorer-Werbevideo.mp4` (29 MB) nur beim Nutzer, nicht im Repo. Neu bauen mit
  `docs/medien-werkzeuge/video2/` (Anleitung `LIESMICH.md`, ca. 10 Minuten). Entwurf/Artifact:
  https://claude.ai/artifact/GM1Hzuu5WU1vjmS69SHP9y. Das alte 7-Minuten-Video (`video/`) bleibt als Werkzeug.

## Stand 10.12.2026: Wappen ohne weißen Rand (Wunsch des Nutzers)

- In allen Kopfzeilen (app.css, Tafel, Tisch, Monitor, TV) nur noch Schatten unter dem Wappen, kein
  zusätzlicher weißer Rand mehr; das Wappen hat seinen eigenen dünnen hellen Rand. Service Worker `pbc-tafel-23` (jetzt `pbc-tafel-24`).

## Stand 10.12.2026: Eine App „TM Scorer“ mit automatischem Wechsel (Version 4.0, Wunsch des Nutzers)

- Nur noch **eine** Android-App `de.pbcgelnhausen.tafel` „TM Scorer“ (Flavor `tisch` und „TM Turnier“ entfallen;
  assetlinks.json behält den Eintrag für `de.pbcgelnhausen.tisch`, damit alte Installationen bis zum Löschen laufen).
  Startet in `/tafel/?app=4`, öffnet Tafel- **und** Tisch-Links. APK jetzt `server/public/apps/tm-scorer.apk`,
  `version.json` = 4 (alte TM-Turnier-Apps zeigen dadurch „Neue App-Version“ → /apps sagt: deinstallieren).
  Der App-Hinweis in `tisch.html` nutzt jetzt ebenfalls den Schlüssel `tafel`.
- **Tafel → Turnier** (Block „Automatischer Wechsel“ vor dem App-Hinweis in `tafel/index.html`): nur wenn
  `pbc-tisch` gesetzt ist (Tisch-Link). Fragt alle 8 s `/api/stand`; Spiel mit Status called/live/confirm an
  diesem Tisch (Turnier oder Ligaspieltag) → Tafel frei (`PBC_TAFEL_BUSY()` false: nicht im Spiel, Sieger fest
  oder 0:0) sofort `/tisch`, sonst 15-s-Hinweis mit „Jetzt wechseln“/„Später“ (5 min je Spiel, sessionStorage).
  Tafel-Stand wird vorher gespeichert. Ohne Internet: nichts.
- **Turnier → Tafel** (`tisch.html`, `backAt`): kein Turnier/Ligaspieltag mehr bzw. Turnier beendet → nach 30 s
  `/tafel/`, Knöpfe „Anzeigetafel öffnen“ und „Hier bleiben“. In der Demo aus. Turnierleitung unverändert.
- Browsertest mit echtem Server: Wechsel sofort/15 s/„Später“, Gerät ohne Tischnummer bleibt, 30 s zurück,
  „Hier bleiben“, Tafel-Stand bleibt. Service Worker `pbc-tafel-22`. Anleitungen nachgezogen.

## Stand 10.12.2026: Apps heißen jetzt „TM Scorer“ und „TM Turnier“ (Version 2.0, Wunsch des Nutzers)

- Name vom Nutzer gewählt: **„TM Scorer“** = Tafel-App (Symbol blau), **„TM Turnier“** = Tisch-App (Symbol
  weiß). „TM“ sind die Initialen des Nutzers (nicht ™). Symbol: Schriftzug „TM“, goldener Strich, „SCORER“.
- Symbole erzeugt `node android/werkzeuge/symbole.js` (adaptive Icons + klassische PNGs je Flavor unter
  `android/app/src/<flavor>/res/`, dazu `server/public/apps/tm-scorer.png` und `tm-turnier.png`).
- `versionCode 2` / `versionName 2.0`, gleicher Schlüssel, gleiche Paketnamen → wird über Version 1.0
  („PBC Tisch“/„PBC Tafel“) installiert, Tischschlüssel und Einstellungen bleiben. Dateinamen der APKs
  (`pbc-tisch.apk`, `pbc-tafel.apk`) unverändert. Seite `/apps`, Webseiten-Titel (Startbildschirm iPhone),
  Anleitungen, Zugangsdaten-Vorlage und Präsentation nachgezogen. Service Worker `pbc-tafel-20`.
- Die Web-Oberfläche selbst trägt weiter das Vereinswappen.
- **Hinweis „Neue App-Version verfügbar“ (Version 3.0, Wunsch des Nutzers):** `android/app/build.gradle` hat
  `APP_VERSION` (= versionCode); die Start-Adresse der App trägt `?app=<Version>`. `tisch.html` und
  `tafel/index.html` (Block „App-Hinweis“ vor `</body>`) merken sich die Zahl in localStorage
  (`pbc-app-tisch`/`pbc-app-tafel`, ältere Apps ohne Parameter über `document.referrer` android-app:// → 2),
  entfernen den Parameter aus der Adresse und vergleichen mit **`server/public/apps/version.json`**. Ist dort
  die Zahl größer: Leiste unten mit „Jetzt holen“ (→ /apps) und ✕ (bis morgen aus). Im normalen Browser nie.
  **Ablauf bei neuer APK:** APP_VERSION erhöhen, bauen, APKs nach `server/public/apps/`, `version.json` auf
  dieselbe Zahl, committen. Service Worker `pbc-tafel-21`.

## Stand 10.12.2026: Android-Apps „PBC Tisch“ und „PBC Tafel“ (APK, Wunsch des Nutzers)

- Grund: Die Chrome-Verknüpfungen verschwanden von den Tablets. Jetzt echte APKs (Trusted Web Activity,
  `com.google.androidbrowserhelper` 2.5.0), Projekt `android/` mit Flavors `tafel` (öffnet `/tafel/`,
  `de.pbcgelnhausen.tafel`) und `tisch` (öffnet `/tisch`, `de.pbcgelnhausen.tisch`). Laufen in Chrome und
  teilen dessen Speicher für pbc.thor27.de → vorhandener Tischschlüssel bleibt. Querformat, Vollbild,
  Tisch-/Tafel-Links öffnen die passende App (autoVerify). Inhalte kommen weiter vom Server, APK nur neu
  bauen bei Änderungen an Name/Icon/URL (dann `versionCode` erhöhen).
- Verteilung ohne Store: `server/public/apps/pbc-tisch.apk` und `pbc-tafel.apk`, Seite **`/apps`**
  (`apps.html`), Typ `.apk` im Server. `server/public/.well-known/assetlinks.json` mit SHA-256 des
  Signierschlüssels (546A4E0D…2C4BDF) für beide Pakete – ohne die Datei zeigt die App oben eine Adressleiste.
  build-demo.js lässt apps/, apps.html, .well-known weg.
- **Signierschlüssel** `pbc-apps.jks` + `keystore.properties` (Passwort): NUR beim Nutzer (am 10.12. als
  Datei übergeben, gehört zu den Zugangsdaten). Nie ins Repo (`android/.gitignore`). Ohne ihn keine Updates
  der installierten Apps (anderer Schlüssel = Deinstallation nötig).
- Bauen: Android SDK (platforms;android-34, build-tools;34.0.0; Lizenz vom Nutzer am 10.12. angenommen),
  Hosts dl.google.com/maven.google.com in der Umgebung freigegeben. `android/local.properties` mit
  `sdk.dir=…`, dann `PBC_KEYSTORE_PROPS=<pfad>/keystore.properties gradle assembleRelease` in `android/`
  (Gradle 8.14, JDK 21). APKs aus `app/build/outputs/apk/<flavor>/release/` nach `server/public/apps/`.
- iPhone/iPad: noch offen. App Store braucht Apple-Entwicklerkonto (99 €/Jahr) und Bau auf einem Mac mit
  Xcode; bis dahin Startbildschirm-Verknüpfung in Safari. Google Play optional (25 €), APK reicht.
- Anleitung Tablets (3 S.) neu: Teil 1 Apps über /apps installieren, Teil 2 Tisch-Link + Tafel-Tischnummer.
  Anleitung (14 S.) und Zugangsdaten-Vorlage (Zeile /apps und Signierschlüssel) nachgezogen.

## Stand 10.12.2026: Tafel – Doppel (2 gegen 2) (Wunsch des Nutzers)

- „Neues Spiel“ → **Spielform Einzel / Doppel** (nicht beim 14.1-Training allein). Im Doppel je Seite
  Spieler + **Partner** (Vereinsliste oder Name). Start nur mit vier verschiedenen Namen (`dblOk`),
  sonst Hinweis. Anzeige überall „A / B“ über `tn(p)`; Namensfelder auf der Tafel im Doppel nur lesbar.
  Zustand `S.dbl`, `S.names2`, `S.mid2` (gespeichert). **Doppel zählen nicht für die Vereinsstatistik**
  (Entscheidung des Nutzers; `counts()` → false). Service Worker `pbc-tafel-19`, Root-`index.html` kopiert.
  Anleitung (14 S.) nachgezogen; Kurzanleitung bewusst unverändert.
- CueScore (`cuescore.com`) ist seit 09.12. in der Umgebung freigegeben (Teilnehmerliste Hausturnier 11.12.
  gelesen, Namen nur im Chat, nirgends gespeichert).

## Sitzungsende 08.12.2026 (abends) – HIER WEITERMACHEN

- **Alles auf `main` gepusht** (letzter Commit „Selbst setzen: Spieler in den leeren Turnierbaum …“).
  Auf den Server kommt es mit dem **automatischen Update in der Nacht zum 09.12.** (Cron 3:17 UTC,
  Abschnitt „Automatische Updates“). Es wird übersprungen, solange ein Spiel `live`/`confirm` ist.
  Danach Tablets (Tafel-Service-Worker `pbc-tafel-18`) und Fernseher einmal neu laden.
- **Neu seit dem letzten Server-Stand (alles nur getestet hier, auf echten Geräten noch nicht bestätigt):**
  1. Android-Navigationsleiste / Statusleiste verdeckten Tasten → Safe-Area-Abstand (Tafel, Tisch-App).
  2. Fernseher: Rand (`/tv?rand=…`, Standard 3 %).
  3. Overlay-Probe `overlay?probe=1` ohne Turnier.
  4. 14.1: „Fehler / Safe“ heißt „Aufnahme beendet“; Taste „Regeln: Fouls“ (WPA/DBU).
  5. Leitstand: zurückgestellte Spiele „Wieder aufrufen“.
  6. Neues Turnier: **„Selbst setzen“** – Spieler in den leeren Turnierbaum bzw. leere Gruppen
     eintragen (Standard „Leer anfangen“), alternativ „Wie eingetragen“ / „Zufällig vorschlagen“.
- **Testturniere auf dem Server löschen:** Der Nutzer hält die Funktionen für fertig und will alle
  Testturniere und Testspieler weg. Claude erreicht den Server nicht (kein Mac verbunden) – der
  Nutzer führt am Mac das Werkzeug aus (Abschnitt „Werkzeug Turniere löschen“), ggf. mit
  `--auch-anmeldungen`, wenn nur Test-Ausschreibungen da sind. Testspieler stecken nur in Turnieren
  und Ausschreibungen, nicht in der Vereinsstatistik (`verein.json`). **Beim nächsten Mal nachfragen,
  ob es erledigt ist.** Lokale Testdaten im scratchpad sind gelöscht.
- **Wartet auf den Nutzer / Verein:**
  - Rückmeldung nach dem Update: Leiste unten/oben auf den Android-Tablets, TV-Rand, Overlay-Probe in
    OBS, neue Knöpfe. Warum die App-Symbole von allen Tablets verschwunden waren, ist ungeklärt
    (Nutzer installiert neu; Verdacht: Browser räumt Startbildschirm-Verknüpfungen/Speicher auf).
  - **Jahreswertung** (Top 10 des Jahres): nur Entwurf, erst nach Vereinsentscheidung bauen.
  - Mailversand (Vorstand), Impressum (Vorstandsnamen, VR-Nummer), Logo in hoher Auflösung,
    Aushang „Hier wird gefilmt“.
- **Optional offen:** Bilder in Anleitungen/Präsentationen zeigen „Regeln: Fouls“ und das Formular
  mit „Wer spielt gegen wen?“ noch nicht (nur im Text); Werbevideo zeigt noch „Fehler / Safe“;
  Turnier-/Ligapartien in die Vereinsstatistik.
- Doku-Stand: Anleitung 14 Seiten, Präsentation Tafel/Liga/Turnier Artifact Version 8
  (Folien `t-auslosen`, `t-leitstand`, `tafel-141`, `liga-tisch` zuletzt geändert), Kurzanleitung 2 Seiten.

## Sitzungsende 03.12.2026 (abends) – Kurzüberblick
- **Alles auf `main` gepusht**, der Nutzer hat danach das Server-Update von Hand angestoßen
  („Update wurde durchgeführt“). Ob Schalter und Kugel-Tasten auf den Tablets ankommen, prüft der
  Nutzer selbst (pbc.thor27.de ist aus der Claude-Umgebung nicht erreichbar). Kommt noch die alte
  Ansicht: Tafel schließen/öffnen (Service Worker `pbc-tafel-12`), sonst Screenshot erbitten.
- Heute dazugekommen (Details in den Abschnitten unten):
  1. HPBV-Mannschafts-Spielbericht auf dem **gescannten Original-Bogen** (`/spielbericht`).
  2. **Kurzanleitung Tafel** für Mitglieder (`docs/Anleitung-Tafel-kurz.pdf`, 2 Seiten, „für 4-Jährige“).
  3. Tafel 14.1: **„Weiterspielen bis …“** nach dem Ziel (Statistik wertet nur das echte Ende).
  4. 14.1-Tasten als **echte Billardkugeln** (Tafel + Tisch-App), mit **Schalter Kugeln / Zahlen**
     unter Zahnrad → Zahnrad (Seite „Verein“), gilt je Tablet für Tafel und Tisch-App.
  5. **Regeln geprüft** (WPA 21.10.2026, HPBV-STO 03.07.2026, Sportprogramm 2026/27): alles stimmt;
     einziger Fund behoben – **Ligaspieltage jetzt mit Winnerbreak**.
  6. **Mannschaft zu dritt** in `/liga` (Häkchen bei der Aufstellung oder Knopf „… nur zu dritt“):
     Partie 4 und 8 gestrichen, spiellos mit vollem Race (z. B. 5:0) für die vollständige
     Mannschaft; beide zu dritt: Partie 4 → Heim, Partie 8 → Gast; nicht in der Oberliga.
     Beide Auslegungen vom Nutzer bestätigt. Commits `1bffd5e`, `551ad89`.
  7. (04.12.) **Shot Clock** für 9-/10-Ball auf Tafel, Tisch-App, Monitor und Stream (Abschnitt unten).
  8. (04.12.) **Neue Turnierleitung:** Startseite mit Kacheln, eigene PIN je Turnierleiter, Zugänge,
     helles Design, **TV-Seite `/tv`** (Abschnitt unten).
- **Server-Update für Punkt 5–8 ist eingespielt** (04.12.2026, mit allem bis „beste Dritte“; vom Nutzer bestätigt).
  Danach in `/liga` prüfen: Häkchen „Team tritt zu dritt an“ sichtbar; auf der Tafel (SW `pbc-tafel-13`)
  bei 9-Ball „Shot Clock“ unter „Neues Spiel“, in der Leitung die Option beim neuen Turnier;
  `/leitung` zeigt die Startseite mit Kacheln, mit Admin-PIN unter „Zugänge“ die Personen anlegen; `/tv` am Fernseher.
- Zum Zurückbauen der Kugel-Tasten: Commit `b392d24` gezielt zurücknehmen (Schalter `a4b81f9`
  hängt daran) – oder einfach überall „Zahlen“ einstellen.
- Doku-Pflege (ständige Anweisung): Handbuch 14 Seiten (`node <scratchpad>/liga/manual.js`),
  Präsentation PDF + Artifact (Version 39; Folie `tafel141` hat Bild-Asset `609d094d…`,
  Folie `leitung` Asset `f3a397c4…` = deck-img/leitstand.png (dunkles Design), Folie `monitore` Asset `9311ed19…` = tv-baum.png,
  Folie `liga` erwähnt Winnerbreak und „zu dritt“), Anleitung Tablets (PDF mit Chromium `preferCSSPageSize`),
  Zugangsdaten-Vorlage (`python3 docs/vorlagen/zugangsdaten-pdf.py`),
  Kurzanleitung (`<scratchpad>/kids/pdf.js`, Bilder in `docs/vorlagen/tafel-bilder/`).
  Der scratchpad ist flüchtig: Bau-Skripte notfalls aus diesen Hinweisen neu schreiben.
- Offen wie gehabt: siehe „Offene Punkte“ unten (Impressum, Tablets einrichten, Probeturnier,
  Logo in hoher Auflösung, Aushang „Hier wird gefilmt“, Mailversand wartet auf Vorstand,
  Turnier-/Ligapartien in die Statistik, Setzliste nur Merkposten).

## Stand 08.12.2026: Paarungen „Selbst setzen“ (Wunsch des Nutzers, Entwurf freigegeben)

- Neues Turnier → „Wer spielt gegen wen?“: **Auslosen** (wie bisher) oder **Selbst setzen**
  (nicht bei Sudden Death). K.-o./Doppel-K.-o.: erste Runde als Paare (`slotCount`: K.-o. pow2,
  Doppel-K.-o. letzte 8 mind. 16, bis zum Finale mind. 4 Plätze), Gruppen: Spieler je Gruppe.
  Zwei Namen nacheinander antippen tauscht sie (auch Freilos). „Wie eingetragen“ = Liste in
  Setzreihenfolge (Freilose wie bei der Auslosung), „Zufällig vorschlagen“ mischt.
- Engine `create(cfg)` nimmt `cfg.seat` (Array mit Namen/null = Freilos bzw. Array von Gruppen),
  `checkSeat` prüft: alle Spieler genau einmal, richtige Länge/Gruppenzahl, kein Spiel mit zwei
  Freilosen, jede Gruppe ≥ 2. `t.seated = true`. `buildDouble(…, preset)`, `buildGroups(…, preset)`.
  Client (`leitung.html`) rechnet `slotCount`/Gruppenzahl gleich; Stand in `PBC.store` „seat“,
  ändert sich Spielerliste/Modus/Gruppenzahl, wird neu vorgeschlagen. Tests in `engine.test.js`.
- Nachtrag (Wunsch: Spieler selbst in den leeren Baum eintragen): Standard bei „Selbst setzen“ ist
  **„Leer anfangen“** (`seatHow='empty'`): alle Plätze frei, Liste „Noch nicht gesetzt“ als Chips.
  Freien Platz antippen → Name antippen → nächster freier Platz ist gewählt (`seatNext`: reichen die
  übrigen Spieler nur noch für ganz leere Spiele, springt er dorthin → keine Doppel-Freilose).
  Chip ohne Auswahl → nächster passender Platz bzw. kleinste Gruppe. Gruppen: „+ Spieler“ je Gruppe
  (auch zum Verschieben, Gruppen dürfen ungleich groß sein). „… herausnehmen“ für den gewählten
  Spieler. Start nur, wenn alle gesetzt sind; freie Plätze werden Freilose.
- Entwurf: `docs/entwuerfe/Entwurf-Selbst-setzen.html`. Anleitung (14 S.), Präsentation (Folie
  `t-auslosen`, Version 8) nachgezogen.

## Stand 08.12.2026: Zurückgestelltes Spiel „Wieder aufrufen“ (Wunsch des Nutzers)

- Engine `sooner`: löscht `lp/ls`, setzt `fr` (laufende Nummer `t.fseq`) → `qEff` = −1e9+fr, steht vor
  allen wartenden Spielen; `assignTables` ruft es auf, sobald Tisch und beide Spieler frei sind
  (`fr` wird beim Aufrufen gelöscht). Leitstand „Als Nächstes“ zeigt die ersten 8 **und alle
  zurückgestellten** Spiele mit Knopf „Wieder aufrufen“, danach Hinweis „als Nächstes“.
  `qEff` in engine.js und client.js gleich halten. Test in `engine.test.js`. Anleitung (14 S.),
  Präsentation (Folie `t-leitstand`, Version 6) nachgezogen.

## Stand 08.12.2026: 14.1-Taste „Regeln: Fouls“ (Wunsch des Nutzers: Fouls und Break-Fouls nach DBU/WPA)

- Anzeigetafel (Mitte unter „Spieler am Tisch tauschen“, auch im Training) und Tisch-App: Fenster mit
  Eröffnungsstoß/Break-Foul (7.3, 7.10), Standardfouls −1 (7.9 mit 3.x), drei Fouls (7.11, 3.13).
  Quelle: WPA Rules of Play 21.10.2026 (Text in `<scratchpad>/wpa/rules.txt`, die WPA-Seite war am
  08.12. nicht erreichbar, billard-union.de aus der Umgebung gesperrt). DBU übernimmt WPA, HPBV-STO 1.7.4.
  Texte in `R141` (in beiden Dateien gleich halten). sw `pbc-tafel-18`. Anleitung (14 S.) und
  Kurzanleitung erwähnen die Taste; Bilder zeigen sie noch nicht.

## Stand 08.12.2026: 14.1-Knopf „Fehler / Safe“ heißt jetzt „Aufnahme beendet“ (Wunsch des Nutzers)

- Tafel (+ Kopie `/index.html`, sw `pbc-tafel-17`) und Tisch-App. Bilder neu: Kurzanleitung `141.jpg`,
  `deck-img/tafel-141.png` (Anleitung, alte Präsentation, Asset 8f47f678…), `deck2-img/tafel-141.jpg`
  und `liga-tisch141.jpg` (neue Präsentation, Assets 29335a4d…/49b2f5f2…, in `pub.py` eingetragen).
  Alle vier PDFs neu, beide Artifacts aktualisiert. Das Werbevideo zeigt noch „Fehler / Safe“ (nicht neu gerendert).

## Stand 08.12.2026: Overlay-Probe ohne Turnier

- `/overlay?probe=1` zeigt eine erfundene Begegnung (Anna Beispiel – Ben Muster, Race to 5, Stand
  zählt alle 8 s hoch, Shot Clock läuft), damit OBS ohne Turnier eingerichtet werden kann.
  Freie Spiele an der Tafel erscheinen weiterhin nicht im Overlay.

## Stand 08.12.2026: Fernseher schnitt den Rand ab (Foto des Nutzers)

- Der Vereins-TV (PEAQ, Browser mit eigener Leiste) zeigte `/tv` zu groß: links, rechts und unten
  abgeschnitten (Overscan des Fernsehers). `/tv` lässt jetzt rundum 3 % frei (`?rand=N`, 0–10,
  wird im Gerät gemerkt; `?rand=0` aus). Empfehlung an den Nutzer: im TV-Menü Bildformat
  „Just Scan“/„Pixelgenau“/„Bildschirmanpassung“, im Browser Vollbild.

## Stand 08.12.2026: Android-Navigationsleiste verdeckte unten Tasten (Foto des Nutzers)

- Auf dem Android-Tablet zeichnet Chrome (mit `viewport-fit=cover`) unter die Navigationsleiste;
  „Spiel starten“ und die untersten Knöpfe lagen dahinter. Anzeigetafel (`.stage .screen`) und
  Tisch-App (`.screen`) halten jetzt oben/unten `env(safe-area-inset-*)` frei; die Einheit `--u`
  rechnet mit der Resthöhe, alles wird etwas kleiner. Zusätzlich lassen sich die beiden Karten auf
  „Neues Spiel“ notfalls scrollen. Service Worker `pbc-tafel-16`, Kopie `/index.html` nachgezogen.

## Stand 07.12.2026: Idee Jahreswertung (Top 10 des Jahres) – NUR ENTWURF, wartet auf Vereinsentscheidung

- Nutzer will erst im Verein klären, ob es das geben soll. **Nicht umsetzen, bis er Bescheid gibt.**
- Klickbarer Entwurf: `docs/entwuerfe/Entwurf-Jahreswertung.html` (eigenständig, erfundene Namen);
  Quelle ohne eingebettete Schrift/Logo: `docs/entwuerfe/jahreswertung-quelle.html`.
- Vom Nutzer gewählt: Punkte = 5 je Teilnahme + Platzpunkte (1.: 30, 2.: 24, 3./4.: 18, 5.–8.: 12,
  9.–16.: 6); alle Turniere zählen (kein Streichergebnis); Mitglieder und Gäste gleich; Anzeige nur
  auf der Statistik-Seite als eigener Reiter „Jahreswertung“ (ohne Vereins-Code), Jahr wählbar, Top 10
  plus „Alle zeigen“, Tipp auf Namen zeigt die Turniere. Gleichstand: mehr Turniersiege, dann bester
  Einzelplatz, sonst geteilter Platz.
- Turnierleitung: Häkchen „Zählt zur Jahreswertung“ beim Anlegen (Standard an), im Archiv änderbar.
- Für die Umsetzung nötig: Endplatzierung je Turnier aus dem Archiv ableiten (gibt es noch nicht;
  KO/Doppel-KO über die Runde des Ausscheidens, Gruppen + KO, Sudden Death über `t.out`), Spieler
  über den Namen zuordnen. Bisherige Turniere wurden gelöscht, die Wertung beginnt mit dem nächsten.
- Bei Umsetzung Anleitung (14 Seiten halten) und Präsentationen nachziehen.

## Stand 06.12.2026: Einstellungen der Anzeigetafel nur mit PIN, 14.1-Tasten beim Spiel aussuchen

- Wunsch des Nutzers: Spieler sollen Logo, Name, Tisch, Farben nicht ändern können; Kugeln/Zahlen
  für 14.1 aber frei wählen. Die Auswahl steht jetzt auf „Neues Spiel“ rechts unter der Schnellwahl,
  sobald 14.1 gewählt ist. Die Seite „Verein“ (Zahnrad → Zahnrad) ist ganz gesperrt und wird mit
  Admin-PIN oder einer selbst gewählten Turnierleiter-PIN entsperrt (`POST /api/tafel/pin`, gleiche
  Bremse wie die Turnierleitung, `staff.any`). Entsperrt bleibt sie nur, bis man die Seite verlässt.
  Vereins-Code an fremden Geräten trägt damit der Vorstand ein. Ohne Server (GitHub Pages, Datei)
  bleibt die Seite offen (`NOSRV`). Service Worker `pbc-tafel-15`.
- `/index.html` (GitHub-Pages-Kopie) war hinter `server/public/tafel/index.html` zurück
  (Shot Clock, Fouls) und ist wieder gleich. **Bei Änderungen an der Tafel immer beide Dateien.**
- Anleitung (14 Seiten) und Anleitung Tablets (Schritt 5: mit Admin-PIN entsperren) angepasst.

## Stand 06.12.2026: Vereinsliste der Anzeigetafel aus den Mannschaftspässen

- Wunsch des Nutzers: An der Tafel die Spieler aus den Mannschaftspässen auswählen können, eigene
  Einträge (z. B. Mitglieder ohne Pass) weiterhin möglich.
- `veveto.js` → `club(L)`: holt für jede eigene Mannschaft (`L.teams`, Team-ID über ein beliebiges Spiel
  aus `L.fixtures`, auch auswärts) den Pass. `verein.js` → `addFromPass(teams)`: fügt nur **neue** Namen
  hinzu (Vergleich ohne Groß/klein), entfernte (`gone`) kommen nicht wieder, nichts wird gelöscht;
  Stand in `V.passSync`. `server.js`: `clubSync()` 8 s nach dem Start und alle 24 h (nicht bei
  `VEVETO=0`), Admin-Aktion `vereinPass` (Knopf „Jetzt aus VeVeTo holen“ auf `/verein`).
  `handle()` darf jetzt ein Promise zurückgeben. Geprüft gegen das echte VeVeTo: 5 Pässe, 36 Spieler.
  Echte Namen stehen nur in `data/verein.json` auf dem Server, nicht im Repo.

## Stand 06.12.2026: Werkzeug „Turniere löschen“ (Wunsch des Nutzers: Testturniere weg)

- `server/src/werkzeuge/turniere-loeschen.js` (liegt unter `src/`, damit es im Docker-Image ist):
  löscht laufendes Turnier + Archiv und deren Minutensicherungen; Ligaspieltage, Statistik, Zugänge
  bleiben. `--auch-anmeldungen` löscht zusätzlich alle Ausschreibungen. Kopie vorher:
  `data/stand.vor-loeschen-<Zeit>.json`. Nur bei gestopptem App-Container ausführen:
  `docker compose stop app && docker compose run --rm --no-deps app node src/werkzeuge/turniere-loeschen.js && docker compose start app`
  (im Ordner `/opt/pbc-anzeigetafel/server`). In der Oberfläche gibt es kein Löschen des Archivs.

## Stand 06.12.2026: Fenster „Sicherungen“ ließ sich nicht schließen (Meldung des Nutzers)

**Auf dem Server eingespielt und vom Nutzer bestätigt (06.12.2026):** Sicherungsfenster, „Später spielen“,
Shot-Clock-Verlängerung und „✓ Korrekter Stoß“ (Commit da2fab2).

- Auf Tablet/Handy war das Fenster höher als der Bildschirm und nicht scrollbar, „Schließen“ unerreichbar.
  Jetzt in `leitung.html` und `liga.html`: `.modal .box` mit `max-height: 100dvh − 32px` und eigenem
  Scrollen, „✕ Schließen“ oben im Sicherungsfenster, Tipp auf den dunklen Hintergrund oder Escape
  schließt jedes Fenster. In der Turnierleitung schließt sich das Fenster nach dem Zurückholen und
  der Leitstand zeigt „Stand von … Uhr zurückgeholt.“ (Ligaseite: Liste bleibt offen mit Hinweis).
- `snapshots.restore` sichert den jetzigen Stand nur noch, wenn er sich seit der letzten
  Sicherung/dem letzten Zurückholen geändert hat (vorher erzwungen → mehrfaches Zurückholen füllte
  die 10 Plätze mit gleichen Ständen). Test in `test/snapshots.test.js`.

## Stand 06.12.2026: „Später spielen (Spieler fehlt)“ im Leitstand

- Wunsch des Nutzers: Spiel nach hinten stellen, wenn ein Spieler noch nicht da ist. „Vom Tisch
  nehmen“ half nicht, weil das Spiel mit seiner alten Priorität sofort wieder an den Tisch kam.
- Neu unter „⋯“ beim Tisch: **Später spielen (Spieler fehlt)** → Admin-Aktion `later` in `engine.js`.
  Das Spiel wird wie bei `recall` zurückgesetzt und bekommt `lp` (= höchste Priorität der gerade
  wartenden Spiele) und `ls` (laufende Nummer). Sortierung der Warteschlange überall über
  `queueOrder` (engine.js und `PBC.queueOrder` in client.js; Leitung, Monitor, TV): hinter allen damals
  wartenden Spielen, aber vor später entstehenden Runden. Beim Aufrufen werden `lp/ls` gelöscht.
  „Als Nächstes“ zeigt „zurückgestellt“. Wartet sonst nichts, kommt es gleich wieder an den Tisch.
- Test in `test/engine.test.js` (K.-o., Gruppen, Doppel-K.-o.). Anleitung (14 Seiten, Kap. 4 und
  Problem-Tabelle) und neue Präsentation (Folie t-leitstand, Artifact Version 4, PDF) nachgezogen.

## Stand 06.12.2026: Shot-Clock-Verlängerung und Fouls zurücksetzen (Meldung des Nutzers)

- **Verlängerung** (Anzeigetafel und Tisch-Tablet): Im laufenden Stoß kamen +30 s schon immer auf
  die Restzeit. Fehler war: Stand die Uhr (vor dem Stoß, z. B. nach einem Foul oder vor dem Break),
  zeigte sie 30+30 = 60, beim Antippen wurde aber wieder auf 30 zurückgesetzt und die Verlängerung
  war weg. Jetzt merkt sich die Uhr das (`pre:true`), der Stoß startet mit Grundzeit + 30 s.
  Der Ring zeigt nach einer Verlängerung den Anteil an Grundzeit + 30 s statt wieder voll.
  Server speichert `clk.pre` mit (Test angepasst).
- **Fouls** (Anzeigetafel 9-/10-Ball): Neben „+ Foul“ erscheint bei Fouls „✓ Korrekter Stoß“
  und setzt die Fouls in Folge auf 0 (vorher nur versteckt durch Antippen der Punkte).
  Service Worker `pbc-tafel-14`. Anleitung-PBC-App angepasst (14 Seiten).
- Tablet Tisch 5 (Android) meldete „falscher Schlüssel“: Ursache nicht geklärt. Hinweise an den
  Nutzer: Großbuchstabe durch Autokorrektur, Samsung Internet vs. Chrome, WhatsApp-Browser;
  Website-Daten von pbc.thor27.de in Chrome löschen, Link frisch aus „Tablets & Bildschirme“.

## Stand 06.12.2026: Neue Präsentation und Werbevideo

- Neue Präsentation (31 Folien) als Slides-Artifact https://claude.ai/artifact/1LJxWRnD9yRJUTaDKAK2Rd
  und als PDF `docs/PBC-App-Tafel-Liga-Turnier.pdf`. Inhalt: Zähltafel (8/9/10/14.1,
  Statistik, mit und ohne Internet), Ligaspieltag (Start, Aufstellung, Tisch, Stand,
  Spielbericht drucken, 14.1-Bogen), Turnier anhand des simulierten „Nikolaus-Cup 9-Ball“
  (15 Spieler, 3 Gruppen + beste Dritte, K.-o., 37 Spiele). Nur erfundene Namen.
  **Diese Präsentation genauso aktuell halten wie die alte.**
- Werbevideo „Die PBC-App“ (ca. 7 Min., kindgerecht erklärt): Stimme Microsoft
  de-AT-IngridNeural über edge-tts (vom Nutzer gewählt, Siri-Stimmen abgelehnt), selbst
  erzeugte Musik, Untertitelspur. Für öffentliche Werbung ggf. über Azure Speech neu
  vertonen (Lizenz). Skripte und Anleitung: `docs/medien-werkzeuge/README.md`.
- Fehler behoben: 14.1-Bogen zeigte bei Ligaspielen die Klasse doppelt
  (`server/public/bogen141.html`).
- **Offen:** Das Video (`PBC-App-Werbevideo.mp4`, 62 MB) liegt nur im Scratchpad der Sitzung
  und wurde dem Nutzer als Datei geschickt. Er will Video und Präsentations-PDF im Ordner
  „Dokumente“ auf dem Mac haben. Aus der Cloud-Sitzung ging das nicht, weil kein Mac-Ordner
  über Remote Control freigegeben war. Nutzer lädt die Dateien selbst herunter oder gibt einen
  Unterordner von „Dokumente“ frei. Geht das Video verloren: mit `docs/medien-werkzeuge/video/`
  neu bauen (ca. 15 Minuten).
- Noch kein Feedback des Nutzers zum Video (Text, Tempo, Musik). Bei Wünschen `scenes.py`
  ändern, nur betroffene Sprachdateien neu erzeugen und dann `audio.py` und `render.py` neu laufen lassen.

## Stand 06.12.2026: Aufstellung aus dem VeVeTo-Mannschaftspass

- **Wunsch:** Namen beider Mannschaften aus dem öffentlichen Mannschaftspass übernehmen; nur ein
  Dropdown zum Antippen plus ein leeres Feld für einen Ersatzspieler.
- **Server `src/veveto.js`:** öffentliche VeVeTo-API ohne Login.
  Spielplan `https://hpbv-veveto.de/api/season/{saison}/{staffel}/league/leg/{1|2}/matches/public`,
  Pass `https://hpbv-veveto.de/api/1/season/{saison}/team/{teamId}/pass`. Saison und Staffel-IDs in
  `liga-data.json` → `veveto`. Gastteam wird über das Spiel gefunden (Heimteam + Datum), weil VeVeTo die
  Vereine anders schreibt. Ergebnis in `state.liga.pass[team] = {at, list:[{name, nr}]}` (öffentlich).
  Lädt nacheinander im Hintergrund: 2 s nach Start, stündlich, nach jeder Liga-Aktion; nur Spieltage, die
  nicht fertig sind, und nur Pässe älter als 12 h. `ligaPass` (Knopf „Neu laden“) erzwingt das Laden.
  `VEVETO=0` schaltet es ab (Tests).
- **liga.js:** `passNr()`; `lineup` speichert `pn:[heim, gast]` je Partie (null bei Ersatzspieler).
- **liga.html:** statt Textfeldern ein Auswahlfeld je Spieler: Liste aus Pass (+ schon eingesetzte
  Spieler, bei Heim auch frühere Heimspieler), ausgegraut wer die Disziplin schon gespielt hat, Hinweis
  „auch in Partie X“; unten Feld „Ersatzspieler“ + OK, „Feld leeren“. Fehlt der Pass: „wird geladen … Neu laden“.
  Nebenbei behoben: liga.html schickte bei Sicherungen/Ergebnis ändern kein `who` mit.
- **Spielbericht:** Pass-Nr.-Spalten werden ausgefüllt.
- **Demo:** erfundene Pässe (keine echten Namen). Test `test/veveto.test.js` mit Stub-Fetch.
- Server braucht Zugriff auf hpbv-veveto.de (HTTPS ausgehend).

## Stand 04.12.2026: Gruppen – mit den besten Dritten auffüllen
**Auf dem Server eingespielt (04.12.2026, vom Nutzer bestätigt)** – zusammen mit Name + eigener PIN und „← Leitung“.
Wunsch des Nutzers: bei z. B. 6 Fünfergruppen kommen die ersten beiden jeder Gruppe plus die besten Dritten
ins Achtelfinale, bis es voll ist.
- **Engine** (`qualify(t)`, exportiert): direkt weiter die ersten `advance` je Gruppe; mit `groupCfg.fill`
  (Standard **an**, im Formular „Bis zur vollen Runde: Mit besten Dritten auffüllen | Freilose“, nur sichtbar
  wenn Gruppen × Weiter keine 2er-Potenz ist) wird bis 4/8/16/32 mit den besten Dritten aufgefüllt, notfalls
  Vierten (5 Gruppen × 2 → 10 + 5 Dritte + 1 Vierter). Vergleich über Gruppen: Anteil Siege, dann Differenz
  und Racks **je Spiel** (`crossCmp`), damit ungleich große Gruppen fair sind.
- **Setzliste** (`startKoAfterGroups`): alle Gruppensieger nach Leistung, dann alle Zweiten, dann die
  Aufgefüllten; Seed s gegen size+1−s → die besten Sieger gegen die Dritten (bzw. Freilos, wenn fill aus),
  schwächere Sieger gegen Zweite, Zweite gegen Zweite. Gleiche Gruppe in Runde 1 wird durch Tausch innerhalb
  derselben Stufe vermieden (14.400 Zufallsrunden ohne Treffer). Geht es genau auf (2 weiter, 2×G = Feldgröße),
  bleiben die alten Kreuzspiele A1–B2.
- **Anzeige** (`PBC.renderGroups`): Kasten „Beste Dritte“ (bzw. Vierte) mit Gruppe, Siegen, Diff;
  die Weiterkommenden grün, in der Gruppentabelle hellgrün (`tr.q.x`). TV: Gruppen in zwei Reihen
  (`.tvgroups`, vorher winzig in einer Spalte).
- Tests: engine.test.js (6×5 → Achtelfinale ohne Freilos, Dritte gegen Sieger; ohne fill 4 Freilose für die
  besten Sieger; 5×4 → 5 Dritte + 1 Vierter). Doku: Handbuch „Modi kurz erklärt“, Folie `modi` (Version 39).

## Stand 04.12.2026: Name + eigene PIN, dunkle Leitung, Ausschreibung unter „Neues Turnier“
Wunsch des Nutzers: „ein wenig dunkler vom Design für die Leitung, aber sie sollte sich dennoch abheben“,
„das mit der PIN und Namen würde ich einbauen, auch für die Spielführer“, und: die neue Ausschreibung stand
fälschlich im Reiter „Anmeldungen“.
- **Design:** `body.dim` in leitung.html (ersetzt `body.light`): dunkles Schiefer-Blau (`--c3:#18202d`,
  Karten `--panel:#212b3b`, Akzent `--acc:#7cbcff`), Kopf in Vereinsblau mit gelbem 3-px-Strich. Die anderen
  Seiten bleiben nachtblau, die Leitung hebt sich so ab.
- **Anmeldung mit Name + PIN** (Server): `auth`/`admin` tragen `who` (Personen-ID oder `'admin'`; leer =
  admin, deshalb geht verein.html unverändert). `leitNames` liefert die freigeschalteten Namen.
  Personen und Mannschaften bekommen eine **Start-PIN**; solange sie gilt, antwortet `auth`/`ligaAuth` mit
  `must:true`, alles andere wird mit „Bitte zuerst eine eigene PIN wählen.“ abgelehnt (auch kein Tischschlüssel).
  `{t:'pinSet',kind:'leit'|'liga',who,pin,neu}` setzt die eigene PIN (6 Ziffern, `captains.weak`: keine
  gleichen Ziffern, Folgen wie 123456/654321, Muster 121212/123123; nicht gleich der Start-PIN). Die Admin-PIN
  bleibt `ADMIN_PIN`. Der Admin sieht eigene PINs nicht mehr (`pin:null`, „selbst gewählt“); „Neue PIN“ gibt eine
  neue Start-PIN. Zwei Mannschaften dürfen dieselbe PIN haben, weil die Mannschaft mitgeschickt wird.
  **Nach dem Update gelten die bisherigen Spielführer- und Personen-PINs als Start-PINs**: jeder wählt beim
  nächsten Anmelden einmal eine eigene.
- **leitung.html:** Kachel „Turniere“ → „Wer bist du?“ (Namen + „Admin“); der zuletzt gewählte Name steht in
  localStorage `pbc-leitLast` (nur Name), dann gleich das PIN-Feld mit „Anderer Name“. Gespeichert: `pin` +
  `leitWho`. PIN-Feld-Modi `login` → `neu1` → `neu2`; oben „PIN ändern“ (nur Personen). Mannschaftskachel:
  `ligaAuth` mit `who:team`, bei `must` gleich eigene PIN wählen, dann `ligaPin`/`ligaWho`/`ligaTeam` und weiter
  auf /liga. `/leitung?team=g2&neu=1` = PIN der Mannschaft ändern. Zugänge: Spalte PIN zeigt Start-PIN oder
  „selbst gewählt“.
- **liga.html:** schickt `who` (`ligaWho`), bei `must` → `/leitung?team=…&neu=1`. Anmeldeseite: Mannschaften
  als Knöpfe (→ PIN-Feld auf /leitung) und das Feld für die Admin-PIN. Oben „PIN ändern“ für Spielführer.
- **„← Leitung“ (client.js, Wunsch des Nutzers):** /leitung merkt sich ihre Adresse in sessionStorage
  `pbc-leitUrl`; jede Seite, die man von dort (auch per Referrer, z. B. neuer Tab) erreicht, zeigt den Knopf
  „← Leitung“ in der Kopfleiste bzw. unten rechts (blendet nach 6 s aus). /liga zeigt ihn immer.
  **Nicht** auf Tafel, Tisch-Tablets, Overlay, TV, Monitoren und der öffentlichen Anmeldeseite (so gewünscht).
- **Neues Turnier:** oben Auswahl „Ausschreiben (Online-Anmeldung)“ | „Gleich auslosen“. „Anmeldungen“ zeigt
  nur noch die Ausschreibungen mit den Gemeldeten und einen Knopf „Neue Ausschreibung“ dorthin.
- Demo: Admin 1234, **Erika Beispiel 200100** (eigene PIN), Spielführer 1001–1005 (gelten als eigene PINs);
  neu angelegte Personen bekommen eine Start-PIN, so lässt sich der Ablauf ausprobieren.
- Doku: Handbuch Kap. 4/5/8/9 (14 Seiten), Zugangsdaten-Vorlage (Start-PIN), Präsentation Folien `leitung`
  und `liga` mit dunklem Leitstand-Bild (Artifact Version 38).

## Stand 04.12.2026: Neue Turnierleitung, Zugänge und TV-Seite (eingebaut)
- Vom Nutzer nach dem Entwurf beauftragt („bau das so ein, auch das mit den 20 Sekunden“).
- **Server:** neue Datei `src/staff.js` → `data/turnierleitung.json` (nicht öffentlich, nicht im Repo):
  Personen {id,name,role (Aufgabe),pin,on,last}. PINs 6-stellig, nie gleich Admin- oder Spielführer-PIN
  (`captains.create(dir, adminPin, taken)` prüft umgekehrt genauso). `leitWho` in `server.js`:
  Admin-PIN → role `admin`, Personen-PIN (nur freigeschaltet) → role `staff`. `auth` liefert
  `role,name,job` und merkt „zuletzt angemeldet“ (höchstens 1× je Minute gespeichert).
  **staff darf alles rund ums Turnier** (anlegen, Ergebnisse, Anmeldungen, Streams, Sicherungen nur
  von Turnieren), **nicht** `staff*`, `verein*`, `liga*`. Admin-Aktionen `staffList/staffAdd/staffToggle/
  staffPin/staffDel` → `{t:'staff',list}`. Personen-PINs gelten **nicht** auf `/liga`.
- **`/leitung` (leitung.html), helles Design** (`body.light` überschreibt die Farbvariablen von app.css;
  Tafel, Tisch, Monitor, TV bleiben dunkel): nicht angemeldet → **Startseite** mit Kachel „Turniere“ und je
  Mannschaft einer Kachel (Kugel in Mannschaftsfarbe, Liga, nächstes Heimspiel bzw. „Spieltag läuft“).
  PIN-Feld mit Ziffernblock (auch Tastatur), Häkchen **„Auf diesem Gerät angemeldet bleiben“** (an =
  localStorage, aus = sessionStorage; `PBC.store.keep/put/del` in client.js). Mannschaftskachel: PIN per
  `ligaAuth` prüfen, fremde Mannschaft → Fehler, dann `ligaPin`/`ligaTeam` speichern und weiter auf `/liga`;
  ist schon eine passende PIN gespeichert, geht es ohne PIN-Feld weiter. **Link je Mannschaft:**
  `/leitung?team=g1` … `g5` öffnet gleich das PIN-Feld. Angemeldet: blaues Band „Name · Aufgabe“ +
  Abmelden, **Reiter** statt Seitenleiste (Leitstand, Anmeldungen, Neues Turnier, Tablets & Bildschirme,
  nur Admin: Zugänge, Ligaspieltage ↗). Leitstand: Fortschrittsring, Kennzahl-Chips, **Tischkarten** mit
  Status-Pille (läuft/aufgerufen/bestätigen/frei/gesperrt), Hauptknopf, ⋯-Menü (Vom Tisch nehmen, Tisch
  sperren, 14.1-Bogen), rechts „Als Nächstes“/„Zuletzt beendet“. `PBC.renderTables` (öffentlich) unverändert.
  **Zugänge** (Admin): Tabelle Personen (Sperren, Neue PIN, Entfernen, zuletzt angemeldet, PINs verdeckt
  bis „PINs anzeigen“), Formular Name + Aufgabe, Spielführer-PINs mit „Link kopieren“ und „Neue PIN“.
- **`/tv` (tv.html)** für den 65″-Fernseher: Ansicht Baum (Baum skaliert auf ~2/3, rechts „Läuft gerade“
  mit Shot Clock und „Aufgerufen“, unten Laufband „Als Nächstes / Zuletzt“) und „Alle Tische“ groß.
  Wechsel alle 20 s (`?wechsel=30`), bei Doppel-K.-o. Gewinner-, Verlierer-, Finalseite nacheinander
  (nur Abschnitte mit bekannten Spielern), Gruppenphase zeigt die Gruppen, Sudden Death die Leben.
  Fest: `?ansicht=baum` / `?ansicht=tische`. Ligaspieltag ohne Turnier: alle Tische groß mit Stand.
- Demo: Admin 1234, Turnierleitung Erika Beispiel (seit dem Namen-Login 200100), Spielführer 1001–1005.
- Tests: `server.test.js` Block „Turnierleitung“ (eigene PIN, Rechte, Sperren, Neue PIN, `/tv`).
- Doku: Handbuch Kapitel 4 (Startseite, Tischkarten, F · Zugänge), 5 (Kachel/Link), 6 (Fernseher);
  Zugangsdaten-Vorlage Abschnitt 1B „Turnierleitung (eigene PINs)“ + `/tv`; „Tablets & OBS“ heißt jetzt
  „Tablets & Bildschirme“; Präsentation Folien `leitung` und `monitore` (Artifact Version 37).
- Entwurf (nur noch Referenz): https://claude.ai/artifact/SjwqSkvN6DD9NDMT8J7Sbt

## Alt: Entwurf neue Turnierleitung
- Wunsch des Nutzers: schöneres Design der Leitung, Knöpfe je Mannschaftsführer (nur PIN), Turnierbereich nur
  für einen Personenkreis (Sportwart, ausgewählte Vorstands-/Vereinsmitglieder), dazu eine Seite für einen
  65″-Fernseher (Baum oder laufende Spiele). Vorgeschlagen und vom Nutzer so beauftragt („bau den Entwurf so“):
  Startseite `/leitung` mit Kachel „Turniere“ + je Mannschaft (nächstes Heimspiel), PIN-Feld mit Häkchen
  „Auf diesem Gerät angemeldet bleiben“, **eigene PIN je Turnierleiter** (Admin legt an, sperrt einzeln, „Neue PIN“),
  Spielführer sehen nur ihre Mannschaft, Admin-PIN darf alles; zusätzlich eigener Link je Mannschaft.
  TV-Seite (Vorschlag `/tv`): Baum füllt 2/3, rechts „Läuft gerade“ mit Shot Clock, unten Laufband
  „Als Nächstes/Zuletzt“; zweite Ansicht „Nur laufende Spiele“ (6 Tische groß), Wechsel alle 20 s.
- Entwurf: https://claude.ai/artifact/SjwqSkvN6DD9NDMT8J7Sbt – inzwischen eingebaut (Abschnitt oben).

## Stand 04.12.2026: Shot Clock (9-/10-Ball)
- Auf Wunsch des Nutzers, mit Claudes Standardwerten (vom Nutzer so bestätigt): **30 s je Stoß,
  60 s für den ersten Stoß nach dem Break, je Spieler 1 Verlängerung (+30 s) pro Rack**. Ab 10 s
  gelb, ab 5 s rot mit Piepton je Sekunde (Ton je Tablet abschaltbar), bei 0 „Zeit! Foul“ (WPA 3.14:
  normales Foul, Ball in der Hand; das Foul tippt der Mensch). Bedienung: Uhr (Kreis) antippen =
  nächster Stoß, „Pause/Weiter“. Liga: **keine** Shot Clock (Sportprogramm 1 k).
- **Tafel** (`index.html`, Kopie `server/public/tafel/`, SW `pbc-tafel-13`): Schalter „Shot Clock
  Aus/An“ unter „Neues Spiel“ nur bei 9-/10-Ball (`S.clock`, Uhrstand `S.ck`, beides in localStorage).
  Uhr ersetzt in der Mitte die 9er/10er-Kugel; „Verlängerung“ je Spieler unter den Fouls.
  „+ Rack gewonnen“ setzt auf „nach dem Break 60 s“ zurück, „+ Foul“ auf 30 s wartend.
- **Turnier:** Leitung → Neues Turnier → „Shot Clock (9-/10-Ball)“ (nicht bei 8-Ball/14.1) →
  `t.clock` (`engine.create`). Die Tisch-App führt die Uhr selbst (kein Warten aufs WLAN) und meldet
  jeden Stand mit Tisch-Aktion `clock` → `m.clk` {run,left,full,brk,paused,ext,at} (Serverzeit).
  `publicState` hat jetzt `now`; `PBC.clockLeft(m)` rechnet mit dem Zeitversatz. Monitor-Tischansicht
  und OBS-Overlay zeigen die Uhr (grün/gelb/rot). Uhr-Meldungen werden nicht offline gepuffert.
- Tests: `engine.test.js` Block „Shot Clock“. Handbuch (14 S.) und Präsentation (Folie `tafel`,
  Artifact Version 36) ergänzt. Kurzanleitung Tafel bewusst ohne Shot Clock (Zusatzfunktion).

## Stand 03.12.2026 (spät): Regeln geprüft, Mannschaft zu dritt, Winnerbreak in der Liga
- **Regel-Check** gegen die Originaltexte (WPA Rules of Play, gültig ab 21.10.2026; HPBV
  Sport- und Turnierordnung 03.07.2026; HPBV Sportprogramm Pool 2026/27 vom 04.09.2026).
  Die DBU-Seite ist aus der Claude-Umgebung nicht erreichbar; laut STO 1.7.4 gelten die
  offiziellen DBU-Regeln, und die DBU übernimmt die WPA-Regeln. Ergebnis: Tafel und Tisch-App
  stimmen (Wechselbreak als Standard 1.3; drei Fouls = Spiel verloren bei 9-/10-Ball 5.8/6.10,
  nicht bei 8-Ball; 14.1: Foul −1, Break-Foul −2 mit Wahl des Gegners, 3. Foul −1−15 und neu
  aufbauen, Break-Foul zählt nicht zu den drei Fouls 7.9–7.11; One Pocket/Bank Pool 12.9/13.10).
- **Einziger Fund, behoben:** Ligaspieltage laufen jetzt mit **Winnerbreak** (`brk: 'winner'` in
  `liga.js` `start()`), Sportprogramm 1.2 „… mit Winnerbreak“. Vorher Wechselbreak.
- **Mannschaft zu dritt** (STO 2.2.3 (3), 2.2.8 (2)/(3), 2.2.13.1; Sportprogramm 1.3 f):
  - In `/liga` bei der Aufstellung Kästchen „Heim/Gast · Team tritt zu dritt an“, oder später im
    Spieltag Knopf „Heim nur zu dritt“/„Gast nur zu dritt“ (mit Sicherheitsabfrage), z. B. wenn
    der 4. Spieler nicht kommt. Geht nicht, solange Partie 4 oder 8 gerade läuft.
  - Dann werden die letzten Partien jedes Durchgangs (Partie 4 und 8) gestrichen und als
    „spiellos gewonnen“ für die vollständige Mannschaft gewertet (eingetragen mit vollem Race,
    z. B. 5:0 – vom Nutzer bestätigt 03.12.2026).
  - Beide zu dritt: je eine Partie für jede Seite (umgesetzt: Partie 4 → Heim, Partie 8 → Gast –
    vom Nutzer bestätigt).
  - Oberliga: nicht erlaubt (Fehlermeldung; laut STO gilt dann „nicht angetreten“, 0:8).
    Zwei Spieler: gilt als nicht angetreten (nicht eigens eingebaut).
  - Spielbericht zeigt einen Vermerk über der Fußnote. Code: `setShort`, `applyShort`,
    `isStruck` in `server/src/liga.js`, Tests in `server/test/liga.test.js`.
- Handbuch (14 Seiten) hat den Punkt „Nur drei Spieler?“ im Liga-Teil.

## Stand 03.12.2026: Sudden Death
- Modus `sudden` (ab 3 Spielern): jeder hat `t.lives` Leben (Standard 3, in der Turnierleitung 1–9), jede
  verlorene Partie kostet eins (`t.life`, Ausscheiden in `t.out` = Platzierung von hinten). Kein fester Plan:
  `assignTables` ruft `sdPair` – freie Spieler, wer weniger gespielt hat (bzw. länger wartet) zuerst, Gegner nur
  unter den bisher seltensten Gegnern (sonst wartet man kurz statt sofort derselben Paarung); nur wenn sonst
  niemand spielt, der beste verfügbare. Rein aus dem Zustand berechnet (Tablets ohne WLAN rechnen gleich).
  Race gilt je Partie. Ansicht „Leben“ (`PBC.renderLives`) statt Turnierbaum, Fortschritt „höchstens“.
- Test: n = 3–24, 1–3 Leben, 1/3/6 Tische: Sieger als einziger mit Leben, alle anderen nach genau L Niederlagen
  raus, Spiele = n·L − Restleben des Siegers.

## Stand 03.12.2026: Multiball, Multiball Light, Doppel-K.-o. bis zum Finale
- **Multiball** (`disc: 'multi'`, 8/9/10) und **Multiball Light** (`'multiL'`, 9/10): `t.choices` (engine `MULTI`).
  Am Tisch-Tablet erst „wer hat das Ausstoßen gewonnen“, dann wählt diese Person die Disziplin und stößt an
  (`lag` mit `disc`, setzt `m.disc`; „Vom Tisch nehmen“ löscht die Wahl). Race gilt für alle Disziplinen gleich.
  Anzeigen (Leitstand, Baum, Monitore, Live, Overlay) zeigen die gewählte Disziplin der Partie; `findAt` setzt
  `t.disc = m.disc`. Auch in der Ausschreibung (signups) wählbar.
- **Doppel-K.-o. bis zum Finale** (`mode: 'double2'`, ab 3 Spielern): `buildDouble(t, players, true)` – volle
  Gewinner- und Verliererseite, Finale Gewinnerseite gegen Verliererseite, Entscheidungsspiel (`resetOf`) nur,
  wenn der Spieler von der Gewinnerseite verliert, sonst `skip` (im Baum ausgeblendet). Test: jeder außer dem
  Sieger genau 2 Niederlagen, 2n−2 (+1) Spiele, n = 3–40.
- Teilnehmerzahl ist in allen Modi frei (Freilose gleichmäßig); Gruppen werden zufällig gelost und
  schlangenförmig verteilt (gleich große Gruppen, keine Setzliste).

## Stand 03.12.2026: 14.1-Tasten als echte Billardkugeln
- Wunsch des Nutzers (nach Entwurfsbild): Die Tasten 1–15 „Wie viele Kugeln liegen jetzt auf dem Tisch?“
  sind gezeichnete Billardkugeln (SVG `kball(n)`: 1–8 voll, 9–15 halb, Farben `KCOL`, Glanz und Schatten).
  Gilt für die Tafel (`index.html` + Kopie `server/public/tafel/`) und das Tisch-Tablet (`tisch.html`).
  „Neuaufbau“ unter der 1, „jetzt“ unter der aktuellen Zahl, Kugeln über „jetzt“ blasser (`.over` 0.6).
  **Schalter „Kugeln / Zahlen“** in den Tafel-Einstellungen (Zahnrad → Verein), gespeichert als
  `S.club.keys` ('balls'|'nums') in `localStorage 'pbc-anzeigetafel'`. Die Tisch-App liest denselben
  Speicher (`numKeys()`), der Schalter gilt also fürs ganze Tablet. Service Worker `pbc-tafel-12`.
  Service Worker zuvor `pbc-tafel-11`. Bilder in Handbuch, Präsentation (neues Asset in der Folie tafel141)
  und Kurzanleitung erneuert.

## Stand 03.12.2026: Tafel – 14.1 weiterspielen nach dem Ziel
- Wunsch des Nutzers: Bei 14.1 nach Erreichen des Ziels weiterspielen. Siegerbildschirm zeigt bei 14.1
  (mit Gegner und Training allein) „Weiterspielen bis“ mit Ziel +25/+50/+100 (Aktion `more`). Beide Ziele
  steigen, die Aufnahme des Siegers läuft weiter (`T.wrun` merkt die Serie, Aufnahme wird zurückgenommen).
  Statistik: Der beim ersten Sieg gemeldete Eintrag wird über `track()` wieder gelöscht, gewertet wird
  erst das echte Ende (mit dem erhöhten Ziel). `snap/undo` sichern jetzt auch `S.targets`.
  Service Worker `pbc-tafel-10`.

## Stand 03.12.2026: Tafel – Vereinsspieler ohne Code auf den Tisch-Tablets
- Wunsch des Nutzers: Spieler sollen sich keinen Vereins-Code merken müssen. Die Tafel nutzt den Tischschlüssel,
  den die Tisch-Tablets schon im localStorage haben (`pbc-key`, gleiche Adresse pbc.thor27.de); `/tafel/?key=`
  speichert ihn auch. Server: `/api/verein/spieler` und `POST /api/verein/spiel` akzeptieren `key` (= TABLE_KEY,
  nur wenn gesetzt, timingSafeEqual, gleiche Bremse). `/statistik` bleibt beim Vereins-Code.
- Namen nicht mehr doppelt: Ist ein Vereinsspieler gewählt, verschwindet das Textfeld; „— Vereinsspieler wählen
  (oder unten anderen Namen) —“ zeigt es wieder (für Gäste). Service Worker `pbc-tafel-9`.

## Stand 03.12.2026: Tischbelegung auf /liga
- Mannschaften sperren sich gegenseitig nicht aus: Ein belegter Tisch wird nie doppelt vergeben, eine Partie
  mit belegtem Wunschtisch wartet (`LG.sync`). Neu: Die Aufstellung zeigt „Gerade nicht frei: …“ und jede
  Tischauswahl „Tisch k · frei / belegt (Mannschaft bzw. Turnier) / vorgemerkt (…)“; vorgeschlagen werden
  freie Tische (reihum). Code: `occupancy/tLabel/tOptions/occText` in `server/public/liga.html`.
- Spielführer landen direkt im Spieltag: Läuft einer ihrer Mannschaft, öffnet /liga ihn nach der Anmeldung
  (`autoOpen` in liga.html). Heutige, nicht gestartete Heimspiele stehen oben im Kasten „Heutigen Spieltag starten“.

## Stand 03.12.2026: Ligaspieltage auf eigener Seite /liga mit Spielführer-PINs

- **Entscheidung des Nutzers:** Spieltage getrennt von der Turnierleitung; jede Mannschaft hat ihren
  Spielführer mit **eigener PIN** (nicht eine gemeinsame). In der Turnierleitung bleibt nur der Knopf
  „Ligaspieltage ↗“ (führt auf /liga), der alte Ligabereich dort ist entfernt.
- `server/src/captains.js`: PINs je Mannschaft in `data/spielfuehrer.json` (6 Ziffern, verschieden, nie gleich
  der Admin-PIN), beim Start für alle Mannschaften erzeugt. `server.js` → `ligaMsg()`: Admin-PIN = alles,
  Spielführer-PIN = nur eigene Mannschaft (`LG.allowed/teamOf` in liga.js), auch Sicherungen nur eigene
  Spieltage. Falsche PINs gebremst wie bei der Leitung (`pinCheck`).
- `server/public/liga.html`: Anmelden, Spielplan der eigenen Mannschaft, Spieltag, Aufstellung (Spalten
  „Heim · …“/„Gast · …“), Ergebnis, Vom Tisch, Tisch ändern, Sicherungen, Spielbericht, 14.1-Bogen. Admin:
  Reiter je Mannschaft und Tabelle „Spielführer-PINs“ mit „Neue PIN“.
- Demo: Spielführer-PINs 1001–1005 (g1–g5), Admin 1234.
- **Die echten Spielführer-PINs entstehen auf dem Server beim ersten Start nach dem Update.** Der Nutzer liest
  sie auf /liga mit der Admin-PIN ab und trägt sie in seine Zugangsdaten-PDF ein (Abschnitt „1A“).
- Tests: `test/server.test.js` prüft PIN-Datei, Rechte (fremde Mannschaft abgewiesen, PINs nicht öffentlich,
  Neue PIN macht alte ungültig).

## Stand 03.12.2026: 14.1 – auch der Gast kann eröffnen

- Wer das Ausstoßen gewinnt, eröffnet (Tablet: `lag` mit k=0/1, `m.breaker`); Aufnahmen werden je
  Spieler gezählt, daher stimmt der Bogen unabhängig davon, wer beginnt. Eigener Test in
  `test/engine.test.js` (Gast eröffnet). `/bogen141` markiert den Eröffnenden mit „Anstoß“ neben dem Namen.
- **Heim/Gast fest:** Im Ligaspieltag ist `p[0]` immer Heim, `p[1]` Gast (Aufstellung, Tablet, Bogen,
  Spielbericht, Wertung in `liga.js`). Das Tisch-Tablet zeigt bei Liga-Partien unter jedem Namen
  „Heim · Mannschaft“ bzw. „Gast · Mannschaft“ (auch auf den Ausstoß-Knöpfen). Der Ruf-Bildschirm nimmt
  die Disziplin jetzt von der Partie (`m.disc`), vorher stand bei Liga-14.1 fälschlich „stößt an“/Race.
- `test/liga.test.js` prüft je Partie: Seiten bleiben, Sieger auf der richtigen Seite, Punkte Heim/Gast
  nachgezählt, auch wenn der Gast eröffnet (beide Fälle, auch 14.1). Ergebnis-von-Hand-Fenster in der
  Turnierleitung beschriftet die Felder mit „Heim · Name“ / „Gast · Name“.

## Stand 03.12.2026: Vereinsstatistik und 14.1-Training allein

Wunsch des Nutzers: „Ich habe gegen Peter 12-mal gespielt und nur 3-mal gewonnen“ sehen und bei
14.1 erkennen, ob die **Aufnahmen bis 100** weniger werden. Entschieden (Nutzer): nur
vereinsintern mit **einem gemeinsamen Vereins-Code** für alle (keine persönlichen Codes, vom Nutzer bestätigt), Spieler aus einer **Vereinsliste**, an der Tafel auswählbar;
gezählt werden **freie Spiele an der Tafel** zwischen zwei Vereinsspielern und **14.1-Training
allein**. Daten **getrennt** vom Turnierbetrieb, Pflege **nicht in der Turnierleitung**.
- **Server** `server/src/verein.js`: eigene Datei `data/verein.json` (`code`, `members`, `games`).
  HTTP: `GET /api/verein/spieler?code=`, `GET /api/verein/statistik?code=`,
  `POST /api/verein/spiel` (Ergebnis mit `gid`; `{gid, del:true}` nimmt es zurück). Falsche Codes
  werden gebremst (8 Versuche/Minute je IP). Verwaltung per WebSocket mit Admin-PIN
  (`vereinGet/Add/Rename/Remove/Code/DelGame`). Entfernte Spieler: `gone`, Spiele bleiben.
- **Seite `/verein`** (PIN): Vereins-Code anzeigen/neu erzeugen, Spieler hinzufügen (ein Name je
  Zeile), umbenennen, entfernen, zuletzt eingetragene Spiele löschen.
- **Seite `/statistik`** (Vereins-Code, Gerät merkt ihn): Spieler wählen → Bilanz gegen andere
  Vereinsspieler (Filter je Disziplin), 14.1-Kurve „Aufnahmen bis Ziel“ (Training allein und
  gewonnene 14.1-Spiele mit erreichtem Ziel; Zielauswahl, Standard 100; beste, Schnitt, Trend
  letzte 5 gegenüber den 5 davor), Tabelle, letzte Spiele.
- **Anzeigetafel** (`/index.html` + Kopie `server/public/tafel/`): Zahnrad → Verein →
  **Vereins-Code**; dann Auswahlfeld „Vereinsspieler wählen“ über dem Namen. 14.1:
  **„Gegner: Mit Gegner / Allein trainieren“** (Fehler/Foul = neue Aufnahme, gleicher Spieler;
  Break-Foul −2 und neu eröffnen; rechts Aufnahmen, Schnitt, HS, letzte Serien). Spielende →
  Ergebnis in `localStorage` (`pbc-tafel-stats`) und an den Server, ohne WLAN später.
  „Letzten Punkt zurück“ nimmt es wieder heraus. Funktioniert nur, wenn die Tafel über den
  Vereinsserver läuft (pbc.thor27.de/tafel/), nicht auf GitHub Pages. Service Worker lässt
  `/api/` durch (Version `pbc-tafel-9`).
- Tests: `test/verein.test.js`, Server-Test (HTTP-Schnittstellen, Code nicht in `/api/stand`).
  Im Browser durchgespielt: Training bis 100, 9-Ball Max gegen Peter, Statistik mit Kurve.
- Offen: Turnier- und Ligapartien fließen (noch) nicht ein (vom Nutzer so gewählt).

## Stand 03.12.2026: Minutensicherung und Tablet ohne WLAN

- **Minutensicherung** (`server/src/snapshots.js`): Jede Minute (`SNAPSHOT_MS`, Standard 60000)
  sichert der Server das **laufende Turnier** (`state.current`, solange nicht beendet) und jeden
  **laufenden Ligaspieltag** – nur wenn sich seit der letzten Sicherung etwas geändert hat.
  Ablage `data/sicherung/<id>/<Zeitstempel>.json`, **die letzten 10 je Turnier/Spieltag**.
  Archiv, Anmeldungen, Einstellungen sind bewusst nicht dabei (Wunsch des Nutzers).
- **Zurückholen** in der Turnierleitung: Knopf „Sicherungen“ beim laufenden Turnier und beim
  laufenden Spieltag (Admin-Aktionen `backups`, `restore`). Ersetzt nur dieses Turnier bzw. diesen
  Spieltag; der Stand davor wird vorher gesichert.
- **Beschädigte `stand.json`:** wird als `stand.json.kaputt-<ts>` aufgehoben, laufendes Turnier und
  Spieltage kommen aus der neuesten lesbaren Sicherung (`recover`). Beim Beenden (SIGTERM/SIGINT,
  z. B. Update) wird der Stand sofort geschrieben und gesichert.
- **Tablet ohne WLAN** (`server/public/tisch.html`): Der Server liefert die Turnierlogik als
  `/assets/engine.js` (`window.PBC_ENGINE`). Antwortet der Server nicht (Tisch-Aktionen warten 3 s,
  dann Neuaufbau der Verbindung) oder ist die Verbindung weg, rechnet das Tablet lokal weiter und
  legt die Eingaben in `localStorage` (`pbc-queue`) ab; gelbes Schild „Kein WLAN · N gespeichert“.
  Sobald die Verbindung steht, werden sie der Reihe nach nachgeschickt. Jede Eingabe hat eine
  Kennung `aid`, der Server zählt sie nur einmal (Merkliste der letzten 5000). Vom Server
  abgelehnte Eingaben (z. B. Partie inzwischen vom Tisch geholt) werden verworfen und gemeldet.
  Grenze: Wird die Seite ohne WLAN neu geladen, lädt sie nicht; die gespeicherten Eingaben bleiben
  aber erhalten und gehen nach dem nächsten Laden raus.
- Tests: `test/snapshots.test.js`, Server-Test prüft `aid`, `/assets/engine.js`, `backups`.
  Ausprobiert: Server mitten in einer 14.1-Partie gestoppt, 3 Eingaben offline, nach dem Neustart
  korrekt übertragen.

## Stand 02.12.2026: Automatische Updates

- `server/auto-update.sh` + `server/install-auto-update.sh` (cron `/etc/cron.d/pbc-update`, 3:17 UTC):
  holt `main`, verschiebt bei laufendem Spiel (`live/confirm` in Turnier oder Ligaspieltag, `stand.json`), testet in
  `node:22-alpine` (`npm ci && npm test` im git-worktree), übernimmt per fast-forward, baut neu,
  prüft `/health` im Container; sonst Rückkehr zur alten Version und Merker
  `/var/lib/pbc-update-fehlgeschlagen`. Lokale Code-Änderungen auf dem Server blockieren das Update.
  Logik mit Schein-Docker getestet (keine neue Version, Spiel läuft, Tests rot, Start scheitert,
  Rückkehr, Merker). **Auf dem Server eingeschaltet am 02.12.2026** (vom Nutzer per SSH ausgeführt, laut Nutzer läuft es).
  Befehl dafür (SSH-Schlüssel nur auf dem Mac):
  `ssh -i ~/.ssh/id_ed25519_pbc root@5.222.78.197 "cd /opt/pbc-anzeigetafel && git pull && cd server && docker compose up -d --build && ./install-auto-update.sh"`
- `setup-server.sh` schaltet die automatischen Updates bei neuen Servern gleich mit ein.

## Stand 02.12.2026: Livestream-Seite

- **Ziel:** 4 Tische mit Webcam per OBS auf YouTube streamen (eine OBS-Instanz je Tisch,
  ein Vereinskanal mit 4 wiederverwendbaren Stream-Schlüsseln; Kanal wird noch eingerichtet).
  Gestreamt wird vom Rechner im Vereinsheim (Ausstattung noch unbekannt).
- **Seite `/live`** (`server/public/live.html`): alle Tische mit Stream im 2×2-Raster,
  darunter Spielstand aus dem Turnier; Tippen zeigt einen Tisch groß, die anderen klein daneben.
  Die iframes werden nur einmal angelegt und nur per CSS umgestellt (Videos laden nicht neu).
  Ton nur beim großen Tisch (YouTube-Befehle per postMessage). Link teilbar als `/live#tisch3`.
- **Links pro Tisch** trägt die Turnierleitung unter „Tablets & OBS → YouTube-Livestreams“ ein.
  `src/streams.js` macht daraus Video-IDs (watch?v=, youtu.be, /live/, Studio-Link, nackte ID),
  gespeichert in `stand.json` als `streams: { "1": "ID" }`, öffentlich im Zustand.
- **Datenschutz:** YouTube (youtube-nocookie.com) erst nach Klick auf „Streams anzeigen“,
  optional auf dem Gerät gemerkt. Datenschutzerklärung um YouTube und Videoaufnahmen ergänzt.
  **Offen:** Aushang im Vereinsheim / Hinweis in der Ausschreibung, dass gefilmt wird.
- **Offen:** Spielstand im Overlay/auf `/live` gibt es nur im Turnierbetrieb. Freies Spiel
  (`/tafel/`) speichert nur auf dem Tablet. Falls auch freies Spiel gestreamt werden soll,
  müsste die Tafel ihren Stand an den Server schicken. Außerdem geplant: OBS-Paket
  (Szenen, Übergänge, Profile, Startskript für Windows) für den Vereinsrechner.

## Stand 02.12.2026: Livegang vorbereitet

- **Server bestellt (02.12.2026):** Hetzner Cloud, Projekt „PBC Turnier“, Server
  `pbc-turnier`, **CPX02** (1 vCPU, 1 GB, 20 GB, x86), **Helsinki**, Ubuntu 24.04,
  Backups an, ca. 7,72 €/Monat, stundengenau ohne Laufzeit. Auf den Namen des
  Nutzers; im Impressum/Datenschutz steht der Verein als Verantwortlicher.
  CX23/CAX11 waren ausverkauft, in DE nur die teurere CPX-Reihe. IP: `5.222.78.197`.
  SSH: `ssh -i ~/.ssh/id_ed25519_pbc root@5.222.78.197` (Schlüssel nur auf dem Mac des Nutzers).
- **`server/setup-server.sh`:** ein Befehl als root auf frischem Ubuntu: Updates,
  Docker, ufw (22/80/443), SSH nur mit Schlüssel, Repo nach `/opt/pbc-anzeigetafel`,
  `data/` für Benutzer 1000, `.env` mit zufälliger PIN + `TABLE_KEY` und
  `IP.sslip.io`, tägliche Sicherung `server/sicherung/` (14 Tage), Start.
- **`/impressum`** (auch `/datenschutz`): Impressum + Datenschutzhinweis, Vereinsdaten
  aus `.env` (`IMPRESSUM_*`, `|` = Zeilenumbruch), fehlende Angaben rot markiert.
  Verlinkt auf Ergebnis- und Anmeldeseite. **Vereinsdaten trägt der Nutzer ein.**
- Turnierleitung bekommt nach PIN-Login den `TABLE_KEY` und zeigt fertige Tablet-Links.
- **Adresse seit 02.12.2026: https://pbc.thor27.de** – Domain thor27.de gehört dem
  Nutzer (privat gekauft, auch für Thor genutzt), DNS bei **Cloudflare**: nur ein
  A-Eintrag `pbc` → 5.222.78.197, „DNS only“. Mail (Email Routing) und Cloudflare
  Tunnel von Thor nicht anfassen. `pbc-gelnhausen.de` gehört NICHT dem Verein
  (Domain-Parking). Alte Adresse 5-222-78-197.sslip.io leitet per `REDIRECT_FROM` weiter.
- **Live seit 02.12.2026:** zuerst unter https://5-222-78-197.sslip.io (Let's Encrypt, Firewall,
  2 GB Swap, tägliche Sicherung). PIN, Tischschlüssel und alle Links stehen in
  `Zugangsdaten_PBC.xlsx` (lokal beim Nutzer, per `.git/info/exclude` nie im Repo).
- Impressum eingetragen (Anschrift Zum Warturm 5, vertreten durch den Vorstand,
  Kontakt-Mail). Empfohlen: Namen der vertretungsberechtigten Vorstände und
  VR-Nummer ergänzen (`IMPRESSUM_VERTRETEN`, `IMPRESSUM_REGISTER`).
- 2FA bei Hetzner ist an, AV-Vertrag abgeschlossen (02.12.2026). Offen: Tablets einrichten, eigene Vereinsdomain ist
  erledigt (pbc.thor27.de).

## Stand 02.12.2026: Anmeldung ohne Konto

Die Spielerkonten (Registrierung mit Mail-Code) waren zu umständlich und hingen am
Mailversand. **Entschieden:** Anmeldung ohne Konto.
- Spieler tippt „Anmelden“, trägt **Vor- und Nachname, Verein (optional), Telefon oder
  E-Mail (eins reicht)** ein und stimmt der Veröffentlichung von Name/Verein zu.
- Sofort auf dem Bildschirm: **6-stelliger Abmelde-Code** (ohne 0/O/1/I/L). Das Gerät
  merkt sich Angaben und Anmeldung (localStorage `pbc-ich`, `pbc-anmeldungen`):
  nächste Anmeldung vorausgefüllt, Abmelden dort mit einem Tipp, auf anderem Gerät
  mit dem Code. Namensvorschläge aus den Teilnehmerlisten.
- Mail nur, wenn eine E-Mail angegeben ist und SMTP läuft (Bestätigung mit Code).
- **Datensparsamkeit:** Telefon und E-Mail werden eine Woche nach dem Turnierdatum
  gelöscht (`SU.purgeContacts`, beim Start und stündlich).
- `server/src/accounts.js` und der Bereich „Spieler & Kontakte“ sind entfernt, alte
  Konten (`state.players`) werden beim Start verworfen. Postausgang steht jetzt unter
  „Anmeldungen“, Spalte „Weg“ zeigt online/nachgemeldet.

## Stand 01.12.2026: Spielerkonten und Leitstand (Konten am 02.12. wieder entfernt)

- **Spielerkonten** (`server/src/accounts.js`): Registrierung mit Name, E-Mail (Pflicht),
  Telefon und Verein (optional), Bestätigung per 6-stelligem Mail-Code, kein Passwort,
  Gerät merkt sich die Sitzung, Anmeldung auf neuem Gerät per Mail-Code.
- **Online-Anmeldung:** nur mit Konto, ein Tipp pro Turnier, **pro Konto nur eine
  Anmeldung je Turnier**, Bestätigungsmail mit Abmelde-Code, Abmelden per Tipp.
- **Mailversand** (`server/src/mailer.js`, nodemailer): SMTP über `.env` (`SMTP_*`,
  `MAIL_FROM`). **Zugangsdaten fehlen noch** (Vorstand klärt Mailserver). Stand
  02.12.2026: Nutzer wartet die Entscheidung des Vorstands ab. Für die Anmeldung ist
  Mail nicht nötig. Vorübergehend über thor27.de ginge nur mit Versanddienst (z. B. Brevo)
  plus SPF/DKIM-Einträgen bei Cloudflare (Mail-Einträge nur mit ausdrücklicher Zustimmung
  ändern) oder über ein eigenes Gratis-Postfach (Port 587; Hetzner sperrt 25/465). Ohne SMTP
  landen Mails im „Postausgang“ der Turnierleitung. In der Demo wird die Mail angezeigt.
- **Turnierleitung als Leitstand für den Laptop:** Seitenleiste, Kennzahlen, Tische,
  „Als Nächstes“, „Zuletzt beendet“, Turnierbaum/Gruppen/Alle Spiele mit Spielersuche;
  neuer Bereich „Spieler & Kontakte“ (E-Mail, Telefon, Listen kopieren, Postausgang);
  Anmeldungen zeigen E-Mail und Telefon, Nachmeldung mit optionaler E-Mail/Telefon.
- Abhängigkeiten aktualisiert (ws 8.23.0, nodemailer 10.6.0), `npm audit` ohne Befund.
- **Anzeigetafel und Tisch-Tablet füllen jetzt jeden Bildschirm** (nicht mehr fest 4:3):
  Maßeinheit `--u = min(1cqw, 1.3333cqh)` statt `cqw`, Bühne `100vw × 100dvh`.
  Größere Spielstände. Getestet bei 1280×690, 1024×768, 1920×1000.
- Präsentation (14 Folien) und PDF aktualisiert: Anmeldung mit Konto, Leitstand, Ligaspieltag.
- **Monitore im Vereinsheim** (`/monitor`, `server/public/monitor.html`): am Gerät wählbar
  Tisch 1–6 (großer Spielstand, nur Anzeige; ohne Spiel „Tisch frei“ + nächste Paarungen)
  oder Turnierübersicht (alle Tische, Als Nächstes, Zuletzt beendet; wechselt alle 20 s
  mit dem Turnierbaum, bei Doppel-K.-o. Seite für Seite, Freilose ausgeblendet).
  Auswahl wird gespeichert, ändern per Doppeltipp unten rechts. Freie Spiele (ohne
  Turnier) erscheinen nicht auf den Monitoren – vom Nutzer so entschieden.
  Monitore brauchen ein Gerät mit Browser (Streaming-Stick, Mini-PC oder Smart-TV).
- **One Pocket und Bank Pool** in der Anzeigetafel (nach WPA-Regeln 21.10.2026, Abschnitt 12/13):
  Ziel 8 Kugeln je Rack (Bank Pool kurz: 5), Race to Racks, Foul −1 (negativ = geschuldete
  Kugeln), 3 Fouls in Folge = Rack verloren, One Pocket „+1 für Gegner“ und Taschen tauschen,
  Kurzregeln in der Tafel. Deutsche Übersetzung: `docs/Regeln-One-Pocket-und-Bank-Pool.md`.
  14.1-Regeln der Tafel gegen WPA 2026 geprüft: stimmen (Break-Foul −2, 3. Foul −1−15).
- **Cloud-Umgebung „PBC Gelnhausen Billard-App“** (personal) mit Zugriff auf wpapool.com.

## Offene Punkte / nächste Schritte

0. **App für andere Vereine (Apple/Google-Store, Web-Version):** Nutzer überlegt – siehe Abschnitt
   „ZUR ENTSCHEIDUNG beim Nutzer (10.12.2026)“. Ebenfalls offen: Schutz der Vereinsstatistik (Empfehlung: Spieler-PIN).
1. ~~Mietserver einrichten~~ **erledigt 02.12.2026:** live unter https://pbc.thor27.de
   (Hetzner, Caddy/HTTPS getestet). Offen: Vorstandsnamen und VR-Nummer im Impressum,
   Tablets einrichten, Probeturnier.
2. ~~Logo in voller Auflösung~~ **erledigt 10.12.2026** (Logopaket vom Nutzer, siehe „Neues Wappen“). Früher:
   `logo.png`, `icons/*`, `server/public/assets/*`, `server/public/tafel/*` ersetzen.
3. ~~Regeln gegen Originaltexte prüfen~~ **erledigt 03.12.2026** (WPA 21.10.2026, HPBV-STO,
   Sportprogramm; siehe Abschnitt „Regeln geprüft, Mannschaft zu dritt“). Liga jetzt Winnerbreak.
4. ~~14.1 im Turnierbetrieb~~ **erledigt 02.12.2026:** Turnier mit Disziplin „14.1 endlos“
   und Punkteziel (Leitung: 10–300 in 5er-Schritten). Das Tisch-Tablet zählt wie die
   Anzeigetafel (Kugeln, die jetzt noch auf dem Tisch liegen; 1 = Neuaufbau; Fehler, Foul −1,
   3. Foul −15 und neu eröffnen, Break-Foul −2 mit Wahl des Gegners, Zurück). Logik in
   `engine.js` (`action141`, Zustand `m.st`, Verlauf `m.hist`); am beendeten Spiel bleiben
   `m.inn` (Aufnahmen) und `m.hs` (Höchstserie). Ergebnisse, Leitung, Monitor zeigen „Aufn./HS“.
5. Mögliche Erweiterungen: Spielerliste/Profile mit Statistik, Rangliste,
   Ligaspieltage (Mannschaften), Check-in am Turniertag, Setzliste,
   Ergebnis-Korrektur bereits beendeter Spiele, mehrere Turniere gleichzeitig.
6. Overlay und Tablets im Vereins-WLAN mit echten Geräten testen.
7. **Ligaspieltage (seit 02.12.2026 im Server eingebaut, siehe unten):** Der Verein hat Mannschaften in
   allen Klassen des HPBV. Spielplan mit Terminen, Heim und Gast soll in die App, der
   Spielführer wählt nur die Begegnung, stellt auf, Partien gehen an die Tische, Gesamtstand
   und Spielbericht. Offen: Datenquelle (ClubCloud? CueScore? PDF?), Spielmodus je Klasse
   (Spielberichtsbogen), Erlaubnis/Schnittstelle beim Verband. Mehrere Heimspiele am selben
   Abend müssen sich die 6 Tische teilen.
   **Stand 02.12.2026 (Entwurf `entwuerfe/ligaspieltag.html`):**
   - Datenquelle geklärt: **VeVeTo** (`hpbv-veveto.de`, Login nötig). Spielpläne kommen
     als JSON über `/api/season/{saison}/{staffelId}/league/leg/{1|2}/matches/public`
     (Saison 2026/27 = 9; Staffel-IDs: OL41=67, VL51=66, VL52=65, LL61=68, LL62=69,
     LL63=75, BL71=70, BL72=72, BL73=71, BL74=73, BL75=79). Excel-Export gibt es dort auch.
     **Achtung, seitenweise:** ohne `?start=0&length=1000` kommen nur die ersten 25 Spiele
     (Feld `recordsTotal` gegen die Anzahl prüfen). Daran fehlten zuerst Spieltage 6–9 und 15ff.
   - Gelnhausen hat 5 Mannschaften: 1 = OL 41, 2 = VL 51, 3 und 4 = LL 62, 5 = BL 72.
     Der Entwurf enthält deren **44 echte Heimspiele** (vollständig, Hin- und Rückrunde).
   - **Keine Uhrzeiten** (vom Nutzer entschieden): Für die Planung zählt nur der Tag.
   - **Keine automatische Tischzuteilung** (vom Nutzer entschieden, wäre zu kompliziert):
     Der Spielführer wählt in der Aufstellung für jede Partie den Tisch (1–6). Haben zwei
     Partien denselben Tisch, startet die zweite, sobald er frei ist. Keine festen Tische je
     Mannschaft, keine Warnungen bei mehreren Heimspielen am selben Tag.
   - **Spieler trägt der Spielführer ein** (beide Mannschaften, freie Eingabe, keine
     festen Spielerlisten). Im 2. Durchgang werden die Namen aus dem 1. vorgeschlagen.
   - **Paarungen frei** (vom Nutzer bestätigt): keine festen Regeln, wer gegen wen spielt.
     Einzige Regel: Ein Spieler darf an einem Spieltag **dieselbe Disziplin nicht zweimal**
     spielen. Die Aufstellung prüft das (Name ohne Groß-/Kleinschreibung) und sperrt das Senden.
   - **Spielmodus laut HPBV-Spielberichten in VeVeTo** (`/spielart/1/spielbetrieb/1/saison/9/spielergebnisse/{id}/anzeige`):
     8 Partien in 2 Durchgängen, 1. Durchgang **14.1, 8-Ball, 9-Ball, 10-Ball**,
     2. Durchgang **14.1, 8-Ball, 10-Ball, 9-Ball**. Erst der 1. Durchgang wird aufgestellt
     und gespielt, danach der 2.
   - **Ausspielziele (14.1 Bälle / 8 / 9 / 10 Race to):** Oberliga 125/7/9/7,
     Verbandsliga 100/6/7/6, Landesliga 75/5/6/5, Bezirksliga 50/4/5/4.
   - **Wertung** (vom Nutzer bestätigt): jede Partie 1 Punkt; die Spiele werden auf dem
     Spielberichtsbogen zusätzlich addiert, **aber nur 8-, 9- und 10-Ball – die 14.1-Bälle
     zählen nicht mit** (vom Nutzer bestätigt). Das 14.1-Endergebnis in Bällen (z. B. 100 : 54)
     steht aber je Partie im Spielbericht.
   - Bei 14.1 werden **Aufnahmen und Höchstserie** je Spieler für die Statistik gebraucht
     (VeVeTo erfasst sie). Das Tisch-Tablet zählt und meldet beides (siehe Punkt 4).
   - **Eingebaut (02.12.2026):** Der Entwurf ist jetzt Teil der App.
     - `server/src/liga-data.json`: Saison, 5 Mannschaften, 44 Heimspiele (aus dem Entwurf).
       Für eine neue Saison diese Datei neu erzeugen (VeVeTo-Abruf siehe oben). Der Server
       übernimmt den Spielplan nur, solange `stand.json` noch keinen hat (`liga.init`).
     - `server/src/liga.js`: Spieltag starten, Aufstellung je Durchgang mit Prüfung
       (Namen, Tisch 1–6, gleiche Disziplin), Partien auf den gewählten Tisch, sobald frei
       (`assign`), Wertung (`totals`), Ergebnis in den Spielplan (`finishDay`), Abstimmung
       der Tische mit einem laufenden Turnier (`sync`, Turnier bekommt `extraBusy`).
       Admin-Aktionen `ligaStart`, `ligaLineup`, `ligaTable`, `ligaResult`, `ligaRecall`,
       `ligaReset`, `ligaFixture`. Server und Demo nutzen denselben Code.
     - Ein Spieltag ist ein „Container“ wie ein Turnier (`kind:'liga'`, `matches`); jede
       Partie hat eigene `disc` und `race`. Die Tisch-Tablets spielen ihn mit denselben
       Aktionen (`engine.tableAction`), 14.1 mit Aufnahmen/Höchstserie.
     - Oberfläche: Turnierleitung → **„Ligaspieltag“** (Spielplan je Mannschaft, Starten,
       Aufstellung, Partienliste mit Ergebnis/Vom Tisch/Tisch ändern, Spielbericht drucken).
       `client.js` hat `findAt` (Turnier oder Liga an Tisch n), `ligaDays`, `ligaTotals`;
       Tisch-App, Monitor (Übersicht zeigt Ligastand), Overlay und Livestream nutzen das.
     - Test: `server/test/liga.test.js` spielt einen ganzen Bezirksliga-Spieltag.
     - `auto-update.sh` wartet auch, wenn eine Ligapartie läuft.
     - Handbuch-PDF hat Kapitel 5 „Ligaspieltag“. Der alte Entwurf
       (`entwuerfe/ligaspieltag.html`) bleibt nur noch als Referenz liegen.
     - Ergebnisse gehen **nicht** automatisch nach VeVeTo (Spielführer trägt sie dort ein).
     - **HPBV-Spielbericht (03.12.2026):** Seite `/spielbericht` (`server/public/spielbericht.html`)
       auf dem **gescannten Original-Bogen des HPBV** (`server/public/assets/spielbericht-hpbv.png`,
       Scan 300 dpi vom Nutzer, auf A4 2480x3508 gebracht, Durchscheinen entfernt). Die Werte liegen
       wie beim 14.1-Bogen absolut in mm darüber (Liga-Kreuz + Nummer, Datum, Heim/Gast, Namen je
       Partie, Spiel/Satz „x : y“, bei 14.1 Bälle/Aufn./HS, Ergebnis, Bemerkung „Spiele …“).
       Ohne `?fid=` leere Vorlage, mit `?fid=` aus dem Spieltag ausgefüllt.
       Button in der Turnierleitung: „Spielbericht ansehen/drucken“. Leere Vorlage als PDF:
       `docs/Spielbericht-HPBV-Vorlage.pdf`. Pass-Nummern, Spiel-Nr. und Unterschriften von Hand.
       Feldlagen (mm) stehen oben im Skript der Seite (`KL`, `NR`, `LINES`, `SP`, `ST`).
       Fußnote „… die letzten Partien zu streichen (Ausgenommen Oberliga)“ steht so auf dem Original. Regel für 3-Spieler-Mannschaften ist seit 03.12.2026 eingebaut
       (Sport- u. Turnierordnung 2.2.3 (3)/2.2.8 (2), Sportprogramm 1 f: ab Bezirks- bis
       Verbandsliga mit 3 Spielern statthaft, letzte Partie Hin- und Rückrunde geht an den Gegner;
       Oberliga mind. 4).
     - **14.1-Bogen mit jeder Aufnahme (03.12.2026):** Die Engine schreibt bei 14.1 jede Aufnahme
       mit: `st.log[k]` = Liste `[Serie +, Foulpunkte −, Summe danach]` (Foul 1, Break-Foul 2,
       3. Foul 16), am Ende `m.log`. Seite `/bogen141` (`server/public/bogen141.html`) legt den
       **Original-HPBV-Bogen „Spielbericht 14.1-Endlos“ (hpbv.de-Download, mit Logo)** als
       Hintergrund (`assets/spielbericht-141.png`) und schreibt die Werte per mm-Position darüber
       (50 Aufnahmen je Blatt, ab 51 weitere Blätter mit überschriebenen Nummern; unten Kugeln,
       Aufnahmen, Durchschnitt, Höchstserie). Knopf „14.1-Bogen“ in der Turnierleitung bei jeder
       14.1-Partie (Turnier „Alle Spiele“ und Ligaspieltag), sobald sie läuft. Archivierte Turniere
       über `&t=` und `/api/turnier/ID`. Partien, deren Ergebnis von Hand eingetragen wurde, haben
       keine Einzelaufnahmen. Aufnahmebegrenzung und Verein (bei Turnieren) bleiben leer.
     - **Fehler nach dem ersten Update (behoben):** `client.js` wurde 1 Stunde im Browser
       zwischengespeichert, die neue `leitung.html` lief mit dem alten `client.js`, die
       Liga-Ansicht brach ab („ltot is not a function“). Jetzt: `.js/.css/.json` mit
       `no-cache`, Demo-Assets mit `?v=`-Version, Turnierleitung zeigt bei einem Fehler
       „Seite neu laden“. `auto-update.sh` wartet nur noch bei `live`/`confirm`, nicht bei
       `called` (ein offen gelassenes Turnier hätte sonst jedes Update blockiert).
8. **Tablets:** Wunsch größer als 11 Zoll (Lenovo Idea Tab Pro 12,7/13", SVITOO 12",
   Doogee 14" besprochen); bei Dauerbetrieb Ladegrenze oder Zeitschaltuhr wegen Akku.
   Server: kleiner VPS, ca. 5–7 €/Monat (Hetzner CX23, netcup).
   Empfehlung: Hetzner CX23 + Backup (~7 €), auf den Verein bestellen, AV-Vertrag
   abschließen; Ausweichlösung netcup, falls Hetzner Neukunden einschränkt.
9. **Später (vom Nutzer zurückgestellt):** Vereinswebseite auf demselben Server
   (WordPress oder schlanke Seite im App-Design, mit Live-Ergebnissen, Anmeldung und
   YouTube-Livestreams per Zwei-Klick-Lösung). Dafür Caddy zentral vor alle Projekte
   stellen. Vorher klären: bestehende Webseite/Anbieter, wer pflegt, Vereins-E-Mails
   über die Domain (Mail-DNS-Einträge nicht anfassen), YouTube-Kanal.
   Thor und private Projekte gehören nicht auf den Vereinsserver.
10. **Merkposten (vom Nutzer zurückgestellt, nicht von selbst ansprechen):** Setzliste bei der
    Gruppenauslosung (z. B. Beste des letzten Turniers in verschiedene Gruppen). Bisher reines Los.

## Arbeitsweise mit dem Nutzer

- Sprache: **Deutsch**, Bedienung so einfach wie möglich (Tablets in der Halle).
- Vor größeren Schritten erst einen **klickbaren Entwurf** zeigen und
  Entscheidungen abfragen.
- Änderungen werden auf `main` dieses Repositorys gepusht (vom Nutzer so gewünscht).
