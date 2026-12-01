# PBC Gelnhausen – Turnierbetrieb

Turniere auslosen und die Spiele automatisch auf die Tablets an den Tischen
schicken. Dazu gibt es eine Zuschauerseite mit Live-Ergebnissen und ein
Overlay für OBS.

| Seite | Adresse | Für wen |
|---|---|---|
| Ergebnisse live | `https://DOMAIN/` | alle, öffentlich |
| Turnierleitung | `https://DOMAIN/leitung` | Turnierleitung (PIN) |
| Tisch-Tablet | `https://DOMAIN/tisch?nr=1` … `?nr=6` | Tablet am jeweiligen Tisch |
| OBS-Overlay | `https://DOMAIN/overlay?tisch=1` | OBS-Browserquelle 1920×1080 |
| Anzeigetafel | `https://DOMAIN/tafel/` | freies Spiel ohne Turnier |
| Anmeldung | `https://DOMAIN/anmeldung` | Spieler registrieren sich und melden sich an |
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
- **K.-o.:** eine Niederlage, raus.

Freilose werden gleichmäßig verteilt. Ein Spieler bekommt nie zwei Tische
gleichzeitig. Getrenntes Race to für Gruppen und K.-o.-Runde.

## Spielerkonten und Anmeldung

- Beim ersten Mal registriert sich ein Spieler mit Name, E-Mail (Pflicht) und
  Telefon (optional). Er bekommt einen 6-stelligen Code per E-Mail und bestätigt
  damit seine Adresse. Ein Passwort gibt es nicht.
- Danach meldet er sich für jedes Turnier mit einem Tipp an. Pro Konto ist nur
  eine Anmeldung je Turnier möglich. Er bekommt eine Bestätigung mit Abmelde-Code.
- Auf einem neuen Gerät: E-Mail eingeben, Code kommt per Mail.
- Die Turnierleitung sieht unter „Anmeldungen“ und „Spieler & Kontakte“ E-Mail und
  Telefon, kann Listen kopieren und Spieler ohne E-Mail nachmelden.
- Mailversand über SMTP (`SMTP_*` in `.env`). Ohne Mailserver landen die Mails im
  „Postausgang“ der Turnierleitung.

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

## Server einrichten (einmalig, ca. 30 Minuten)

1. **Server mieten:** ein kleiner Linux-Server reicht, z. B. bei Hetzner
   (CX22) oder netcup, ca. 5–7 € im Monat. Betriebssystem: Ubuntu 24.04.
2. **Adresse:** bei eurem Domain-Anbieter einen DNS-Eintrag (A-Record) wie
   `turnier.pbc-gelnhausen.de` auf die IP des Servers setzen. Ohne eigene
   Domain geht auch `IP-mit-Bindestrichen.sslip.io`, z. B. `203-0-113-10.sslip.io`.
3. **Docker installieren** (als root auf dem Server):
   ```
   curl -fsSL https://get.docker.com | sh
   ```
4. **Programm holen:**
   ```
   git clone https://github.com/Torsten2705/pbc-anzeigetafel.git
   cd pbc-anzeigetafel/server
   cp .env.example .env
   nano .env        # DOMAIN und ADMIN_PIN eintragen
   ```
5. **Starten:**
   ```
   docker compose up -d --build
   ```
   Nach ca. einer Minute ist `https://DOMAIN/` erreichbar. Das
   HTTPS-Zertifikat holt Caddy automatisch.

## Aktualisieren

```
cd pbc-anzeigetafel && git pull && cd server && docker compose up -d --build
```

Der Turnierstand liegt in `server/data/stand.json` und bleibt bei Updates
erhalten. Zum Sichern diese Datei kopieren.

## Tablets einrichten

In der Turnierleitung unter „Tablets & OBS“ stehen alle Links. Jeden
Tisch-Link einmal auf dem Tablet am Tisch öffnen und zum Home-Bildschirm
hinzufügen (iPad: Teilen → „Zum Home-Bildschirm“, Android: ⋮ → „App
installieren“). Das Tablet merkt sich seine Tischnummer.

## Entwicklung

```
npm install
ADMIN_PIN=123456 npm start     # http://localhost:3000
npm test                       # spielt hunderte Turniere durch
```
