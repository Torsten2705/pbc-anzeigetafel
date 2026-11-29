# PBC Gelnhausen – Anzeigetafel

> **Turnierbetrieb** (Auslosung, Spiele aufs Tisch-Tablet, Live-Ergebnisse,
> OBS-Overlay) liegt im Ordner [`server/`](server/README.md).

Zählt Billardspiele auf Tablets (iPad und Android) im Querformat:
8-, 9- und 10-Ball mit Winnerbreak oder Wechselbreak sowie 14.1 endlos
mit Foulregeln nach WPA. Die Tafel ist eine reine Webseite in einem
kleinen nginx-Container. Es gibt keine Datenbank, jedes Tablet speichert
seinen Spielstand selbst.

## Link

**https://torsten2705.github.io/pbc-anzeigetafel/**

Die Tafel liegt auf GitHub Pages. Jede Änderung auf `main` ist nach
wenigen Minuten dort online.

## Eigener Server (optional)

Voraussetzung: Docker (Docker Desktop unter Windows/macOS) auf einem
Rechner, NAS oder Raspberry Pi im Vereinsnetz.

```
docker compose up -d --build
```

Die Tafel ist dann im Vereins-WLAN erreichbar unter

    http://<IP-des-Rechners>:8080

Die IP zeigt unter Windows `ipconfig`, unter macOS/Linux `ip a` bzw.
`ifconfig` (z. B. `192.168.178.20`).

## Öffentlicher Link (optional)

Soll die Tafel auch außerhalb des Vereinsnetzes laufen oder ist ein
HTTPS-Link nötig (für Vollbild und Offline-Betrieb auf Android):

```
docker compose --profile link up -d --build
docker compose logs link
```

In der Ausgabe steht eine Adresse wie
`https://irgendwas-zufaelliges.trycloudflare.com`. Sie ändert sich bei
jedem Neustart. Für eine feste Adresse (z. B. tafel.pbc-gelnhausen.de)
einen benannten Cloudflare-Tunnel mit Vereinskonto einrichten.

## Auf den Tablets

1. Adresse in Safari (iPad) bzw. Chrome (Android) öffnen.
2. Zum Startbildschirm hinzufügen:
   iPad: Teilen → „Zum Home-Bildschirm“;
   Android: Menü ⋮ → „Zum Startbildschirm hinzufügen“ / „App installieren“.
3. Über das Symbol starten: Die Tafel läuft dann ohne Browserleiste.

Nach dem ersten Aufruf über HTTPS funktioniert die Tafel auch ohne Netz.

## Aktualisieren

```
docker compose up -d --build
```

Bei Änderungen an den Dateien in `sw.js` die `VERSION`
hochzählen, damit die Tablets die neue Fassung laden.

## Aufbau

- `index.html` – die komplette Tafel (HTML, CSS, JavaScript)
- `sw.js` – Offline-Cache
- `fonts/` – Schriften Barlow und Saira Condensed (SIL Open Font License)
- `nginx.conf`, `Dockerfile`, `docker-compose.yml` – Container
