# PBC Gelnhausen – Turnierbetrieb

Turniere auslosen und die Spiele automatisch auf die Tablets an den Tischen
schicken. Dazu gibt es eine Zuschauerseite mit Live-Ergebnissen und ein
Overlay für OBS.

| Seite | Adresse | Für wen |
|---|---|---|
| Ergebnisse live | `https://DOMAIN/` | alle, öffentlich |
| Turnierleitung | `https://DOMAIN/leitung` | Turnierleitung (Admin-PIN) |
| Ligaspieltage | `https://DOMAIN/liga` | Spielführer (eigene PIN je Mannschaft), Vorstand mit Admin-PIN |
| Tisch-Tablet | `https://DOMAIN/tisch?nr=1` … `?nr=6` | Tablet am jeweiligen Tisch |
| OBS-Overlay | `https://DOMAIN/overlay?tisch=1` | OBS-Browserquelle 1920×1080 |
| Livestreams | `https://DOMAIN/live` | alle, öffentlich: YouTube-Streams der Tische nebeneinander mit Spielstand, Tippen = groß |
| Anzeigetafel | `https://DOMAIN/tafel/` | freies Spiel ohne Turnier |
| Anmeldung | `https://DOMAIN/anmeldung` | Spieler melden sich zu Turnieren an (ohne Konto) |
| Spielbericht | `https://DOMAIN/spielbericht` | leerer HPBV-Spielbericht; aus der Turnierleitung ausgefüllt |
| 14.1-Bogen | `https://DOMAIN/bogen141` | Original-HPBV-„Spielbericht 14.1-Endlos“ mit jeder Aufnahme; Knopf „14.1-Bogen“ in der Turnierleitung |
| Impressum/Datenschutz | `https://DOMAIN/impressum` | öffentlich, Angaben aus `.env` |
| Monitore | `https://DOMAIN/monitor` | Monitore im Vereinsheim: Auswahl Tisch 1–6 oder Turnierübersicht (`?tisch=3`, `?ansicht=uebersicht`, `&wechsel=20`) |

## Turniermodi

- **Gruppen + K.-o.:** Jeder gegen jeden in Gruppen, die Besten jeder Gruppe
  kommen in die K.-o.-Runde (Kreuzspiele A1–B2, B1–A2 …). Tabelle nach Siegen,
  bei zwei Punktgleichen direkter Vergleich, danach Rack-Differenz und
  gewonnene Racks.
- **Doppel-K.-o., letzte 8 K.-o.:** Gewinner- und Verliererseite, bis 8
  Spieler übrig sind (4 ohne Niederlage, 4 aus der Verliererseite). Danach
  Viertelfinale (Gewinnerseite gegen Verliererseite), Halbfinale, Finale.
  Ab 9 Spielern.
- **Doppel-K.-o. bis zum Finale** (`double2`): volle Gewinner- und Verliererseite, Finale
  Gewinnerseite gegen Verliererseite, Entscheidungsspiel, wenn der Spieler von der
  Gewinnerseite verliert. Ab 3 Spielern.
- **Sudden Death** (`sudden`): jeder hat 3 Leben (einstellbar), jede Niederlage kostet eins; freie
  Spieler werden laufend gepaart (möglichst neue Gegner), bis einer übrig ist. Ab 3 Spielern.
- **Multiball** (`disc: multi`, 8/9/10) und **Multiball Light** (`multiL`, 9/10): Wer das
  Ausstoßen gewinnt, wählt am Tisch-Tablet die Disziplin der Partie.
- **K.-o.:** eine Niederlage, raus.

Freilose werden gleichmäßig verteilt. Ein Spieler bekommt nie zwei Tische
gleichzeitig. Getrenntes Race to für Gruppen und K.-o.-Runde.

## Ligaspieltage (HPBV)

- Eigene Seite **`/liga`**, getrennt von der Turnierleitung (dort nur ein Link). Jede Mannschaft hat eine
  **Spielführer-PIN** (6 Ziffern, `data/spielfuehrer.json`, nicht im öffentlichen Zustand, beim ersten Start
  erzeugt). Mit ihr sieht und bearbeitet der Spielführer nur die Spieltage seiner Mannschaft (Server prüft
  jede Aktion, `LG.allowed`). Mit der Admin-PIN: alle Mannschaften und „Spielführer-PINs“ (anzeigen, neu erzeugen).
  WebSocket: `{t:'liga', pin, a:'ligaAuth'|'ligaPins'|'ligaPinNew'|'backups'|'restore'|'liga…'}`.
- Heimspiele der 5 Mannschaften (Spielplan aus
  VeVeTo in `src/liga-data.json`), Begegnung starten, je Durchgang 4 Partien
  aufstellen (Heim, Gast, Tisch 1–6). Die Partien gehen an den gewählten Tisch,
  sobald er frei ist, und laufen am Tablet wie Turnierspiele.
- Modus: 8 Partien, 1. Durchgang 14.1 · 8 · 9 · 10, 2. Durchgang 14.1 · 8 · 10 · 9.
  Ziele je Klasse (14.1 Bälle / 8 / 9 / 10): OL 125/7/9/7, VL 100/6/7/6,
  LL 75/5/6/5, BL 50/4/5/4. 1 Punkt je Partie, Spiele nur aus 8/9/10-Ball.
- Niemand darf an einem Spieltag dieselbe Disziplin zweimal spielen (wird geprüft).
- Turnier und Ligaspieltag können gleichzeitig laufen; die Tische werden abgestimmt.
- HPBV-Spielbericht: `/spielbericht?fid=…` (ausgefüllt) bzw. `/spielbericht` (leere Vorlage), druckfertig A4.
- Logik in `src/liga.js`, Test `test/liga.test.js`.

## Vereinsstatistik

- `https://DOMAIN/verein` (Admin-PIN): Liste der Vereinsspieler und Vereins-Code.
- Anzeigetafel: Spieler aus der Liste wählen. Zugang über den Tischschlüssel (`pbc-key`, gesetzt vom
  Tisch-Link, `?key=` an `/api/verein/spieler` bzw. `key` im POST) oder den Vereins-Code (Zahnrad → Verein).
  Freie Spiele zwischen zwei Vereinsspielern und 14.1-Training allein gehen nach Spielende an
  den Server (ohne WLAN später).
- `https://DOMAIN/statistik` (Vereins-Code): Bilanz gegen andere Spieler, 14.1-Verlauf
  „Aufnahmen bis 100“. Daten in `data/verein.json`, getrennt vom Turnierbetrieb.

## Sicherungen und WLAN-Ausfall

- Laufendes Turnier und laufende Ligaspieltage werden jede Minute gesichert (nur bei Änderungen),
  die letzten 10 Stände je Turnier/Spieltag liegen in `data/sicherung/`. Zurückholen in der
  Turnierleitung über „Sicherungen“. Ist `data/stand.json` beschädigt, holt der Server das Laufende
  beim Start aus der neuesten Sicherung.
- Fällt am Tisch das WLAN aus, zählt das Tablet weiter (Turnierlogik `/assets/engine.js`) und schickt
  die Eingaben nach, sobald die Verbindung wieder steht. Doppelt gesendete Eingaben zählt der Server
  nur einmal.

## Anmeldung

- Kein Konto, kein Passwort, kein Mail-Code. Spieler tippen beim Turnier auf
  „Anmelden“ und tragen Vor- und Nachname, Verein (optional) und Telefon oder
  E-Mail ein.
- Danach sehen sie sofort ihren **Abmelde-Code** (6 Zeichen). Das Gerät merkt
  sich Anmeldung und Angaben: Abmelden dort mit einem Tipp, auf einem anderen
  Gerät mit dem Code. Wer eine E-Mail angibt, bekommt eine Bestätigung.
- Die Turnierleitung sieht unter „Anmeldungen“ Telefon und E-Mail, kann Listen
  kopieren, Spieler entfernen und vor Ort nachmelden.
- Telefon und E-Mail werden **eine Woche nach dem Turnier automatisch gelöscht**.

## Ablauf am Turniertag

1. Turnierleitung öffnet `/leitung`, meldet sich mit der PIN an, trägt
   Spieler ein und lost aus.
2. Jedes spielbereite Spiel geht automatisch an einen freien Tisch. Das
   Tablet piept und zeigt „Neues Spiel“.
3. Am Tisch tippen die Spieler an, wer das Ausstoßen gewonnen hat, und
   zählen die Racks.
4. Ist das Race erreicht, bestätigen **beide Spieler** das Ergebnis mit
   ihrem Namen. Falsch gezählt? „Letztes Rack zurücknehmen“.
5. Der Sieger rückt im Turnierbaum vor, der Tisch bekommt das nächste Spiel.

Die Turnierleitung kann jederzeit ein Ergebnis selbst eintragen, ein Spiel
vom Tisch nehmen oder einen Tisch sperren (z. B. wenn ein Tablet ausfällt).

## Server einrichten (einmalig, ca. 15 Minuten)

1. **Server mieten:** ein kleiner Linux-Server reicht (1 vCPU, 1–2 GB RAM),
   z. B. Hetzner Cloud oder netcup, Standort in der EU, **Ubuntu 24.04**. Bei der Bestellung den **SSH-Schlüssel** einfügen und Backups
   dazubuchen. AV-Vertrag im Kundenkonto abschließen.
2. **Einrichten** (als root auf dem Server, z. B. `ssh root@IP`):
   ```
   curl -fsSL https://raw.githubusercontent.com/Torsten2705/pbc-anzeigetafel/main/server/setup-server.sh | bash
   ```
   Das Skript installiert Updates, Docker und eine Firewall, schaltet die
   Passwort-Anmeldung per SSH ab, legt `.env` mit zufälliger PIN und
   Tischschlüssel an, richtet eine tägliche Sicherung ein und startet alles.
   Ohne eigene Domain ist die Seite unter `IP-mit-Bindestrichen.sslip.io`
   erreichbar, z. B. `https://203-0-113-10.sslip.io`.
3. **Impressum eintragen:** `nano /opt/pbc-anzeigetafel/server/.env`
   (Zeilen `IMPRESSUM_…`), danach `docker compose up -d` im Ordner `server`.
4. **Eigene Adresse:** beim Domain-Anbieter einen A-Record (bei Cloudflare „DNS
   only“), z. B. `pbc.thor27.de`, auf die IP setzen, in `.env` `DOMAIN=` ändern
   und die alte Adresse als `REDIRECT_FROM=` eintragen, dann `docker compose up -d`.

## Aktualisieren

**Automatisch (empfohlen):** Einmal einschalten mit
```
sudo /opt/pbc-anzeigetafel/server/install-auto-update.sh
```
Danach prüft der Server jede Nacht (3:17 Uhr UTC), ob es auf GitHub eine neue Version gibt.
Er testet sie zuerst (`npm test` in einem Node-Container) und übernimmt sie nur, wenn alle
Tests bestehen. Läuft gerade ein Spiel an einem Tisch, wird verschoben. Startet die neue
Version nicht, geht er automatisch auf die alte zurück und versucht diese Version nicht noch
einmal. Protokoll: `tail -n 30 /var/log/pbc-update.log`. Ausschalten: `sudo rm /etc/cron.d/pbc-update`.
Sofort von Hand anstoßen: `sudo /opt/pbc-anzeigetafel/server/auto-update.sh`.

**Von Hand:**
```
cd /opt/pbc-anzeigetafel && git pull && cd server && docker compose up -d --build
```

## Tablets einrichten

In der Turnierleitung unter „Tablets & OBS“ stehen alle Links (mit
Tischschlüssel, falls `TABLE_KEY` gesetzt ist; diese Links nicht öffentlich teilen). Jeden
Tisch-Link einmal auf dem Tablet am Tisch öffnen und zum Home-Bildschirm
hinzufügen (iPad: Teilen → „Zum Home-Bildschirm“, Android: ⋮ → „App
installieren“). Das Tablet merkt sich seine Tischnummer.

## Livestreams (YouTube)

Pro Tisch mit Kamera läuft ein eigener Livestream (eine OBS-Instanz je Tisch,
alle im selben YouTube-Kanal mit je einem eigenen Stream-Schlüssel). In der
Turnierleitung unter „Tablets & OBS → YouTube-Livestreams“ für jeden Tisch den
Link zum Stream eintragen (YouTube Studio → Teilen) und speichern. Die Seite
`/live` zeigt dann alle eingetragenen Tische im Raster mit dem Spielstand aus
dem Turnier; Tippen auf einen Tisch zeigt ihn groß (mit Ton). Auf der
Ergebnisseite erscheint ein Hinweis „Streams ansehen“. YouTube wird erst nach
Zustimmung geladen (Zwei-Klick-Lösung, steht so in der Datenschutzerklärung).
In YouTube muss beim Stream „Einbetten zulassen“ an sein.

## Entwicklung

```
npm install
ADMIN_PIN=123456 npm start     # http://localhost:3000
npm test                       # spielt hunderte Turniere durch
```
