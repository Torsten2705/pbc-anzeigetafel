# Werkzeuge für Präsentation und Werbevideo

Mit diesen Skripten sind entstanden:

- `docs/PBC-App-Tafel-Liga-Turnier.pdf` (31 Folien) und das Claude-Artifact
  https://claude.ai/artifact/1LJxWRnD9yRJUTaDKAK2Rd
- das Werbevideo „Die PBC-App“ (ca. 7 Minuten, 1920×1080, Stimme, Musik, Untertitel)

Die Skripte nutzen absolute Pfade im Scratchpad einer Claude-Sitzung (`SP`), also
vor dem Benutzen die Pfade oben in den Dateien anpassen. Die Bilder selbst liegen
nicht im Repository, sie werden mit `sim/` neu aufgenommen.

## 1. Screenshots aus einem simulierten Turnier und Ligaspieltag (`sim/`)

Testserver mit Testdaten starten (Test-PIN, keine echten Zugangsdaten):

```bash
cd server && PORT=3999 DATA_DIR=/tmp/sim-data ADMIN_PIN=4711 VEVETO=0 node src/server.js
```

Dann die Skripte `a-…` bis `i-…` der Reihe nach mit `node` ausführen. Nur erfundene
Spielernamen verwenden.

## 2. Präsentation (`deck/`)

```bash
python3 gen.py          # Folien für das Slides-Artifact (deck2/project)
python3 build2.py && node render2.js && python3 grid2.py   # PDF + Kontrollbilder
python3 pub.py          # Bildpfade auf die Blob-IDs des Artifacts umstellen, dann veröffentlichen
```

## 3. Werbevideo (`video/`)

Drehbuch und Sprechtext stehen in `scenes.py`. Reihenfolge:

```bash
python3 tts.py          # Sprache: edge-tts, Stimme de-AT-IngridNeural, Tempo -6 %
python3 layers.py && node shoot.js   # Bildebenen je Szene
python3 audio.py        # Zeitplan, selbst erzeugte Musik (lizenzfrei), Ducking, Untertitel
python3 render.py       # Szenen rendern und zusammenfügen
```

`edge-tts` braucht in der Cloud-Sitzung `--proxy "$HTTPS_PROXY"` und den Host
`speech.platform.bing.com`. Die Stimme ist eine Microsoft-Neural-Stimme über den
kostenlosen Edge-Dienst. Für eine sichere Lizenz bei öffentlicher Werbung die gleiche
Stimme über Azure Speech (kostenpflichtig) erzeugen; `scenes.py` bleibt gleich.
